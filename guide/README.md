# របៀបដាក់ guide.html លើ GitHub

## ១. ដាក់ទំព័រណែនាំ (ធ្វើតែប៉ុណ្ណឹងក៏ប្រើបាន)
1. បើក repo `Wedding-Invitation` ក្នុង GitHub → **Add file → Upload files**។
2. ដាក់ `guide.html` ក្នុង folder ដូចគ្នានឹង `index.html` (root) រួចចុច **Commit changes**។
3. រង់ចាំប្រហែល ១–២ នាទី ទំព័រនឹងបើកបានតាម
   `https://konkhmer406424-svg.github.io/Wedding-Invitation/guide.html`
4. ចង់ឲ្យមាន Link ពីកម្មវិធីមកទំព័រណែនាំ ដាក់ `<a href="guide.html">របៀបប្រើ</a>` ក្នុង `index.html`។

ពេលនេះប៊ូតុង «មានសំណួរទេ? (AI)» នឹងបញ្ជូនអ្នកសួរទៅ Telegram @LTMediakh_bot។ ដើម្បីឲ្យ AI ឆ្លើយពិតៗ ធ្វើជំហានទី ២។

## ២. បើក AI ឆ្លើយសំណួរ (ជាជម្រើស)
GitHub Pages មិនអាចលាក់សោ API បានទេ ដូច្នេះត្រូវមាន server តូចមួយ។ ឯកសារ `worker.js` ជា Cloudflare Worker ដែលហៅ `claude-haiku-5-5`។
1. Cloudflare → **Workers & Pages → Create → Worker** → ចុច **Edit code** → paste ខ្លឹមសារ `worker.js` → **Deploy**។
2. Worker → **Settings → Variables and Secrets** → បន្ថែម **Secret** ឈ្មោះ `ANTHROPIC_API_KEY` ដាក់សោ API របស់អ្នក។
3. ចម្លង URL របស់ Worker (ឧ. `https://xxx.workers.dev`)។
4. បើក `guide.html` ក្នុង GitHub (រូបខ្មៅដៃ) រកបន្ទាត់ `var ENDPOINT="";` ដាក់ URL ចូល រួច Commit។

**បើអ្នកមាន server AI ស្រាប់ហើយ**៖ ប្រើវាបាន គ្រាន់តែឲ្យវាទទួល `POST` ជា JSON `{"messages":[{"role":"user","content":"..."}]}` ហើយឆ្លើយ `{"reply":"..."}`។ ដាក់ URL វាក្នុង `ENDPOINT`។ អត្ថបទណែនាំរបស់ AI (system prompt) ស្ថិតក្នុង `worker.js` ចម្លងទៅ server របស់អ្នកបាន។

## ៣. សុវត្ថិភាព និងថ្លៃចំណាយ
- កុំដាក់សោ API ក្នុង `guide.html` ឬ GitHub ដាច់ខាត។
- ការត្រួតពិនិត្យ Origin ក្នុង Worker ការពារបានតែ browser ប៉ុណ្ណោះ មនុស្សអាចក្លែងបាន។ សូមកំណត់ **ដែនកំណត់ចំណាយ (spend limit)** លើសោ API ក្នុង Anthropic Console និងបើក **Rate limiting** ក្នុង Cloudflare (WAF → Rate limiting rules)។
- Worker កំណត់ចម្លើយអតិបរមា ៦០០ token និងសំណួរ ៥០០ តួអក្សរ ដើម្បីកាត់បន្ថយថ្លៃ។

## ៤. កែអត្ថបទ
- តម្លៃ លក្ខខណ្ឌ និងគោលការណ៍ឯកជនភាព ស្ថិតក្នុង `guide.html` ស្វែងរកពាក្យ `លក្ខខណ្ឌប្រើប្រាស់` ហើយកែ។
- បើកែតម្លៃ ឬច្បាប់ សូមកែក្នុង `worker.js` (ផ្នែក `SYSTEM`) ឲ្យដូចគ្នាដែរ មិនដូច្នោះ AI នឹងឆ្លើយតាមព័ត៌មានចាស់។
