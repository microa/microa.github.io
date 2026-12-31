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

test("global emoji ranking is independent of text pagination and preserves legacy entries", async (t) => {
  t.mock.method(globalThis,"fetch",async () => new Response(JSON.stringify({success:true, hostname:"microa.github.io"})));
  const env = {DB:database(), SITE_ORIGIN:origin, TURNSTILE_SECRET_KEY:"test-secret"};
  const submit = (body) => worker.fetch(request("/messages","POST",{token:"verified",...body}),env);
  for (let i=0;i<16;i++) assert.equal((await submit({name:"Guest",message:"note "+i})).status,201);
  for (let i=0;i<20;i++) assert.equal((await submit({message:"👻"})).status,201);
  for (let i=0;i<12;i++) assert.equal((await submit({message:"❤️"})).status,201);
  assert.equal((await submit({message:"💩"})).status,201);
  assert.equal((await submit({message:"👎"})).status,201);
  assert.equal((await submit({name:"Named guest",message:"👻"})).status,201);
  const first = await (await worker.fetch(request("/messages?kind=text"),env)).json();
  assert.deepEqual(first.reactions,[{emoji:"👻",count:20},{emoji:"❤️",count:12},{emoji:"💩",count:1}]);
  assert.equal(first.messages.length,15);
  assert.equal(first.messages[0].name,"Named guest");
  assert(first.messages.every(m=>m.name!=="Anonymous"));
  const second=await (await worker.fetch(request("/messages?kind=text&before="+first.next_before),env)).json();
  assert.equal(second.messages.length,2);
  assert.equal(second.next_before,null);
  assert.equal(second.reactions,undefined);
  const legacy=await (await worker.fetch(request("/messages"),env)).json();
  assert(legacy.messages.some(m=>m.name==="Anonymous" && m.message==="👎"));
});
