import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";
import worker from "../worker.mjs";

const origin = "https://microa.github.io";
function database() {
  const sql = new DatabaseSync(":memory:");
  sql.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8"));
  return {
    prepare(query) {
      return {
        all: async () => ({results:sql.prepare(query).all()}),
        bind(...args) {
          return {
            all: async () => ({results:sql.prepare(query).all(...args)}),
            first: async () => sql.prepare(query).get(...args)
          };
        }
      };
    }
  };
}
const request = (path, method = "GET", data, from = origin) => new Request("https://worker.example" + path, {
  method, headers:{"Origin":from, ...(data === undefined ? {} : {"Content-Type":"application/json"})},
  ...(data === undefined ? {} : {body:JSON.stringify(data)})
});
const guest = (i) => ({name:"Visitor " + i, message:"hello " + i, token:"verified"});
test("public counters; unlimited repeated likes; atomic SQL; invalid item and origin rejected", async () => {
  const env = {DB: database(), SITE_ORIGIN:origin};
  const get = async () => (await (await worker.fetch(request("/likes"), env)).json()).counts;
  assert.equal(Object.keys(await get()).length, 28);
  assert.equal((await get())["publication-moclip"], 0);
  assert.equal((await get())["news-2026-11-moclip"], 0);
  assert.equal((await worker.fetch(request("/likes/news-2026-11-moclip","POST",{}),env)).status,200);
  assert.equal((await get())["news-2026-11-moclip"], 1);
  const responses = await Promise.all(Array.from({length:50}, () => worker.fetch(request("/likes/publication-moclip","POST",{}),env)));
  assert(responses.every(r => r.ok));
  assert.equal((await get())["publication-moclip"], 50);
  assert.equal((await get())["publication-mocrop"], 0);
  assert.equal((await worker.fetch(request("/likes/not-a-paper","POST",{}),env)).status,404);
  assert.equal((await worker.fetch(request("/likes/publication-moclip","POST",{},"https://other.example"),env)).status,403);
  assert.equal((await get())["publication-moclip"],50);
});
test("guestbook validation, verification, persistence, text, and pagination", async (t) => {
  t.mock.method(globalThis,"fetch",async (url, opts) => new Response(JSON.stringify({
    success: new URLSearchParams(opts.body).get("response") === "verified",
    hostname:"microa.github.io"
  })));
  const env = {DB:database(), SITE_ORIGIN:origin, TURNSTILE_SECRET_KEY:"test-secret"};
  const submit = (body) => worker.fetch(request("/messages","POST",body),env);
  assert.equal((await submit({message:"",token:"verified"})).status,400);
  assert.equal((await submit({message:"a".repeat(501),token:"verified"})).status,400);
  assert.equal((await submit({message:"hello",token:"invalid"})).status,403);
  assert.equal((await submit({message:"hello",token:"verified",website:"bot"})).status,400);
  assert.equal((await submit({message:"hello",token:"verified",name:"a".repeat(49)})).status,400);
  assert.equal((await worker.fetch(request("/messages","POST",guest(0)),{DB:env.DB,SITE_ORIGIN:origin})).status,403);
  for(let i=1;i<=16;i++) assert.equal((await submit(guest(i))).status,201);
  const stored = await submit({message:"<img src=x onerror=alert(1)>",token:"verified"});
  assert.equal(stored.status,201);
  assert.equal((await stored.json()).message.name,"Anonymous");
  const first = await (await worker.fetch(request("/messages"),env)).json();
  assert.equal(first.messages.length,15);
  assert.equal(first.messages[0].message,"<img src=x onerror=alert(1)>");
  const second = await (await worker.fetch(request("/messages?before="+first.next_before),env)).json();
  assert.equal(second.messages.length,2);
  assert.equal(second.next_before,null);
  assert.equal((await worker.fetch(request("/messages?before=bad"),env)).status,400);
});

test("disagreement counts are independent, unique per browser, and reversible", async () => {
  const env = {DB: database(), SITE_ORIGIN:origin};
  const alice = "84fa4a0a-1234-4d01-a8e3-d7ba28629024";
  const bob = "12f53111-8274-4d11-b247-fdd77fcd1043";
  const charlie = "97b3307d-2f9f-45cd-844c-4c7a2fec38e4";
  const item = "publication-moclip";
  const toggle = async (visitor, active, id = item) => {
    const response = await worker.fetch(request("/challenges/"+id, "POST", {visitor, active}), env);
    assert.equal(response.status, 200);
    return response.json();
  };
  const state = async visitor => (await (await worker.fetch(request("/challenges/status", "POST", {visitor}), env)).json());
  assert.equal(Object.keys((await state(alice)).counts).length, 21);
  assert.deepEqual(await toggle(alice, true), {count:1, active:true});
  assert.deepEqual(await toggle(alice, true), {count:1, active:true});
  assert.deepEqual(await toggle(bob, true), {count:2, active:true});
  assert.deepEqual(await toggle(charlie, false), {count:2, active:false});
  assert.deepEqual((await state(alice)).active, [item]);
  assert.deepEqual((await state(charlie)).active, []);
  assert.equal((await state(charlie)).counts[item], 2);
  assert.deepEqual(await toggle(alice, false), {count:1, active:false});
  assert.deepEqual(await toggle(alice, false), {count:1, active:false});
  assert.deepEqual(await toggle(bob, false), {count:0, active:false});
  assert.deepEqual((await state(alice)).active, []);
  assert.equal((await worker.fetch(request("/challenges/"+item,"POST",{visitor:"invalid",active:true}),env)).status,400);
  assert.equal((await worker.fetch(request("/challenges/"+item,"POST",{visitor:alice,active:"yes"}),env)).status,400);
  assert.equal((await worker.fetch(request("/challenges/service-session-chair","POST",{visitor:alice,active:true}),env)).status,404);
  assert.equal((await worker.fetch(request("/challenges/"+item,"POST",{visitor:alice,active:true},"https://other.example"),env)).status,403);
  assert.equal((await worker.fetch(request("/likes/"+item,"POST",{}),env)).status,200);
  assert.deepEqual(await toggle(alice,true),{count:1,active:true});
  assert.equal((await (await worker.fetch(request("/likes"),env)).json()).counts[item],1);
  assert.deepEqual(await toggle(alice,false),{count:0,active:false});
  assert.equal((await (await worker.fetch(request("/likes"),env)).json()).counts[item],1);
});
