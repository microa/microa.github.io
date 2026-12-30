---
permalink: /
title: ""
excerpt: ""
author_profile: true
redirect_from: 
  - /about/
  - /about.html
---

{% if site.google_scholar_stats_use_cdn %}
{% assign gsDataBaseUrl = "https://cdn.jsdelivr.net/gh/" | append: site.repository | append: "@" %}
{% else %}
{% assign gsDataBaseUrl = "https://raw.githubusercontent.com/" | append: site.repository | append: "/" %}
{% endif %}
{% assign url = gsDataBaseUrl | append: "google-scholar-stats/gs_data_shieldsio.json" %}

<span class='anchor' id='about-me'></span>

**Hi, I'm Binhua Huang.** I'm an AI researcher at University College Dublin, working on **efficient visual intelligence**.

My research focuses on video understanding, vision-language models, and open-vocabulary detection, with an emphasis on reducing computation through compressed-domain motion and model compression. My earlier work explored tactile sensing, robotics, and embedded systems.

# 🔥 News {#news}
- *2026.11*: &nbsp;📝 MoCLIP has been published in The Visual Computer! [[paper]](https://link.springer.com/article/10.1007/s00371-026-04794-3) [[code]](https://github.com/microa/MoCLIP) <span class="engagement-like" data-like-id="news-2026-11-moclip"></span>
- *2026.09*: &nbsp;📝 Optimal Brain Connection, has been accepted at IEEE Transactions on Multimedia and is now available on: [[paper]](https://doi.org/10.1109/TMM.2026.3732964) <span class="engagement-like" data-like-id="news-2026-09-optimal-brain-connection"></span>
- *2026.07*: &nbsp;📝 EarthCamQA, has been accepted at iEMSs and is now available on: [[paper]](https://soumyabratadev.wordpress.com/wp-content/uploads/2026/07/huang2026earthcamqa.pdf) [[code]](https://github.com/microa/realtime-urban-visual-qa) <span class="engagement-like" data-like-id="news-2026-07-earthcamqa"></span>
- *2026.03*: &nbsp;📝 MoCrop, has been accepted at IEEE IJCNN. [[paper]](https://doi.org/10.1109/IJCNN69854.2026.11728465) [[code]](https://github.com/microa/MoCrop) <span class="engagement-like" data-like-id="news-2026-03-mocrop"></span>
- *2026.02*: &nbsp;📝 MoCLIP-Lite, has been accepted at IEEE CISP and is now available on IEEE Xplore: [[paper]](https://doi.org/10.1109/CISP-BMEI68103.2025.11259157) [[code]](https://github.com/microa/MoCLIP-Lite) <span class="engagement-like" data-like-id="news-2026-02-moclip-lite"></span>
- *2026.01*: &nbsp;📝 TinyDrop has been accepted at IEEE ICASSP! [[paper]](https://doi.org/10.1109/ICASSP55912.2026.11464424) <span class="engagement-like" data-like-id="news-2026-01-tinydrop"></span>
- *2025.10*: &nbsp;🤝 Contributed MV-Only (high-speed mode) to mv-extractor. [[upstream]](https://github.com/LukasBommes/mv-extractor) [[my fork]](https://github.com/microa/hs-mv-extractor) [[PyPI]](https://pypi.org/project/motion-vector-extractor/) <span class="engagement-like" data-like-id="news-2025-10-mv-extractor"></span>
- *2025.09*: &nbsp;📝 Preprinted MVP on arXiv: [[paper]](https://arxiv.org/abs/2509.18388) [[code]](https://github.com/microa/MVP) <span class="engagement-like" data-like-id="news-2025-09-mvp"></span>


# 📝 Latest Publications {#publications} 

**2026**
- **Training-Efficient Video Action Recognition Through Vision-Language Semantic Priors and Compressed-Domain Motion Fusion**  
  **B. Huang**, Z. Cui, W. Yao, Y. Li, and S. Dev  
  The Visual Computer, 42, 600 (2026) · [[paper]](https://link.springer.com/article/10.1007/s00371-026-04794-3) [[code]](https://github.com/microa/MoCLIP) <span class="engagement-like" data-like-id="publication-moclip"></span>

- **Optimal brain connection: Towards efficient structural pruning**  
  S. Chen, W. Ma, **B. Huang**, Q. Wang, G. Wang, W. Sun, L. Huang, D. John  
  IEEE Transactions on Multimedia [[paper]](https://doi.org/10.1109/TMM.2026.3732964) [[arXiv]](https://arxiv.org/abs/2508.05521) [[code]](https://github.com/ShaowuChen/Optimal_Brain_Connection) <span class="engagement-like" data-like-id="publication-optimal-brain-connection"></span>

- **EarthCamQA: An Agentic LLM–VLM Framework for Real-Time Visual Question Answering in Urban Environments**  
  **B. Huang**, W. Yao, Y. Li, D. A. Cabrera, S. Dev  
  iEMSs 2026 [[paper]](https://soumyabratadev.wordpress.com/wp-content/uploads/2026/07/huang2026earthcamqa.pdf) [[code]](https://github.com/microa/realtime-urban-visual-qa) <span class="engagement-like" data-like-id="publication-earthcamqa"></span>

- **MoCrop: Training Free Motion Guided Cropping for Efficient Video Action Recognition**  
  **B. Huang**, W. Yao, S. Chen, G. Wang, Q. Wang, S. Dev  
  IEEE IJCNN 2026 [[paper]](https://doi.org/10.1109/IJCNN69854.2026.11728465) [[code]](https://github.com/microa/MoCrop) <span class="engagement-like" data-like-id="publication-mocrop"></span>

- **TinyDrop: Tiny Model Guided Token Dropping for Vision Transformers**  
  G. Wang, Q. Wang, **B. Huang**, S. Chen, D. John  
  IEEE ICASSP 2026 [[paper]](https://doi.org/10.1109/ICASSP55912.2026.11464424) [[arXiv]](https://arxiv.org/abs/2509.03379) <span class="engagement-like" data-like-id="publication-tinydrop"></span>

**2025**
- **MoCLIP-Lite: Efficient Video Recognition by Fusing CLIP with Motion Vectors**  
  **B. Huang**, N. Wang, A. Pakrashi, S. Dev  
  IEEE CISP 2025 [[paper]](https://doi.org/10.1109/CISP-BMEI68103.2025.11259157) [[code]](https://github.com/microa/MoCLIP-Lite) <span class="engagement-like" data-like-id="publication-moclip-lite"></span>

- **MVP: Motion Vector Propagation for Zero-Shot Video Object Detection**  
  **B. Huang**, N. Wang, W. Yao, S. Dev  
  arXiv preprint [[paper]](https://arxiv.org/abs/2509.18388) [[code]](https://github.com/microa/MVP) <span class="engagement-like" data-like-id="publication-mvp"></span>

- **DCentNet: Decentralized multistage biomedical signal classification using early exits**  
  X. Li, **B. Huang**, B. Cardiff, D. John  
  Biomedical Signal Processing and Control [[paper]](https://doi.org/10.1016/j.bspc.2024.107468) [[code]](https://github.com/microa/DCentNet) <span class="engagement-like" data-like-id="publication-dcentnet"></span>

**2024**
- **Dynamic liquid volume estimation using optical tactile sensors and spiking neural network**  
  **B. Huang**, S. Fang, M. Yin et al.  
  Springer - Intelligent Service Robotics [[paper]](https://doi.org/10.1007/s11370-023-00488-0) <span class="engagement-like" data-like-id="publication-tactile-volume"></span>

More papers on <a href='https://scholar.google.com/citations?user=WsVak2gAAAAJ'><img src="https://img.shields.io/badge/Google%20Scholar-grey?style=flat&logo=Google%20Scholar&labelColor=f6f6f6"></a> <a href='https://scholar.google.com/citations?user=WsVak2gAAAAJ'><img src="https://img.shields.io/endpoint?url={{ url | url_encode }}&logo=Google%20Scholar&labelColor=f6f6f6&color=9cf&style=flat&label=citations"></a>.

# 🧩 Open-Source Projects & Contributions
- **mv-extractor** — Contributor (2025)  
  A fast H.264/MPEG-4 motion-vector extractor with optional RGB decode skipping.  
  • Key: Implemented **Motion-Vectors-Only** / frame-decode skipping mode; docs & tests; acknowledged upstream.  
  • Links: [Upstream](https://github.com/LukasBommes/mv-extractor) · [My fork](https://github.com/microa/hs-mv-extractor) · <a href="https://pypi.org/project/motion-vector-extractor/"><img alt="PyPI" src="https://img.shields.io/pypi/v/motion-vector-extractor"></a>  
  <a href="https://github.com/LukasBommes/mv-extractor"><img alt="GitHub stars" src="https://img.shields.io/github/stars/LukasBommes/mv-extractor?style=social"></a> <span class="engagement-like" data-like-id="project-mv-extractor"></span>


- **GelPixel** — Tactile Sensing (RCAR 2023)  
  A single-pixel tactile sensor research release, including the dataset, multi-target regression code, Fourier parameters, and sensor-structure comparison notebook.  
  • Links: [Repository](https://github.com/microa/GelPixel) · [Paper](https://ieeexplore.ieee.org/abstract/document/10249300) · [Dataset](https://github.com/microa/GelPixel/blob/main/Data/OUT_FILE_CMB20.csv)  
  <a href="https://github.com/microa/GelPixel"><img alt="GelPixel GitHub stars" src="https://img.shields.io/github/stars/microa/GelPixel?style=social"></a> <span class="engagement-like" data-like-id="project-gelpixel"></span>

- **CNC_5axis** — Motion Control  
  A Python interface for five-axis CNC control over serial communication, supporting distance-based movement, timed movement, direction selection, and speed adjustment.  
  • Links: [Repository](https://github.com/microa/CNC_5axis)  
  <a href="https://github.com/microa/CNC_5axis"><img alt="CNC_5axis GitHub stars" src="https://img.shields.io/github/stars/microa/CNC_5axis?style=social"></a> <span class="engagement-like" data-like-id="project-cnc-5axis"></span>

- **Cloud IoT System** — Embedded IoT  
  An IoT prototype connecting 8051/STM32 devices through ESP8266 WiFi to TCP cloud services for temperature monitoring, data logging, and remote control; includes firmware and hardware diagrams.  
  • Links: [Repository](https://github.com/microa/Cloud_IoT_System) · [Hardware diagrams](https://github.com/microa/Cloud_IoT_System/tree/main/Diagram)  
  <a href="https://github.com/microa/Cloud_IoT_System"><img alt="Cloud IoT System GitHub stars" src="https://img.shields.io/github/stars/microa/Cloud_IoT_System?style=social"></a> <span class="engagement-like" data-like-id="project-cloud-iot"></span>

# 👨‍💻 Service
- Session Chair: IJCNN2026
- Program Committee: AAAI2027, AAAI2026, SWC2026
- Session Assistant: RCAR2023
- Reviewer: IEEE T-PAMI, IEEE T-IP, IEEE T-MM, IEEE T-ASE, IEEE T-IM, AAAI, ACM MM, ACM WWW, IEEE ICRA, IEEE ICASSP, IEEE IJCNN, BMVC



# 👨‍💻 Research Focuses
- **Video Understanding** ([Outputs](/video-recognition/)) · 2025 - present
- **Model Compression** ([Outputs](/model-compression/)) · 2023 - 2025
- **Embodied Intelligence** ([Outputs](/robotics/)) · 2021 - 2023

# 🏃‍♂️ Personal life
- 🏃‍♂️ Completed two marathons (42.195 km)  

<link rel="stylesheet" href="{{ '/assets/css/engagement.css' | relative_url }}?v=7">
<section class="engagement-guestbook" id="guestbook" aria-labelledby="guestbook-title" data-api="{{ site.engagement_api_url | escape }}" data-turnstile-sitekey="{{ site.engagement_turnstile_site_key | escape }}">
  <h1 id="guestbook-title">📖 Guestbook</h1>
  <p class="engagement-intro">Thanks for visiting! Leave a note if you like.</p>
  <div class="guestbook-quick-reactions" aria-labelledby="guestbook-quick-title">
    <strong id="guestbook-quick-title">Quick reaction</strong>
    <div class="guestbook-reaction-buttons">
      <button type="button" class="guestbook-reaction-button" data-guestbook-reaction="❤️" title="Love" aria-label="React: Love" disabled>❤️</button>
      <button type="button" class="guestbook-reaction-button" data-guestbook-reaction="👍" title="Like" aria-label="React: Like" disabled>👍</button>
      <button type="button" class="guestbook-reaction-button" data-guestbook-reaction="😂" title="Laugh" aria-label="React: Laugh" disabled>😂</button>
      <button type="button" class="guestbook-reaction-button" data-guestbook-reaction="😊" title="Smile" aria-label="React: Smile" disabled>😊</button>
      <button type="button" class="guestbook-reaction-button" data-guestbook-reaction="👏" title="Applause" aria-label="React: Applause" disabled>👏</button>
      <button type="button" class="guestbook-reaction-button" data-guestbook-reaction="🎉" title="Celebrate" aria-label="React: Celebrate" disabled>🎉</button>
      <button type="button" class="guestbook-reaction-button" data-guestbook-reaction="👎" title="Disagree" aria-label="React: Disagree" disabled>👎</button>
      <button type="button" class="guestbook-reaction-button" data-guestbook-reaction="💩" title="Poop" aria-label="React: Poop" disabled>💩</button>
    </div>
    <p id="guestbook-reaction-status" role="status" aria-live="polite"></p>
  </div>
  <div class="engagement-guestbook-grid">
  <div class="engagement-guestbook-entries" aria-labelledby="guestbook-entries-title">
    <h2 id="guestbook-entries-title">Visitor messages</h2>
    <div id="guestbook-messages" aria-live="polite"></div>
    <button type="button" class="engagement-more" id="guestbook-more" hidden>Load older messages</button>
  </div>
  <form id="guestbook-form" aria-labelledby="guestbook-form-title">
    <h2 id="guestbook-form-title">Leave a message</h2>
    <label for="guestbook-name">Name (optional)</label>
    <input id="guestbook-name" name="name" maxlength="48" autocomplete="off" placeholder="Anonymous">
    <label for="guestbook-message">Message</label>
    <textarea id="guestbook-message" name="message" rows="3" maxlength="500" required placeholder="Say hello…"></textarea>
    <div class="engagement-honeypot" aria-hidden="true"><label>Leave blank <input name="website" tabindex="-1" autocomplete="off"></label></div>
    <div id="guestbook-challenge"></div>
    <button class="engagement-post" type="submit" disabled>Post message</button>
    <small>Messages are public. Please do not include personal or sensitive information.</small>
    <p id="guestbook-status" role="status" aria-live="polite"></p>
  </form>
  </div>
</section>
<p id="engagement-status" class="engagement-status" role="status" aria-live="polite"></p>
<script defer src="{{ '/assets/js/engagement.js' | relative_url }}?v=4"></script>

