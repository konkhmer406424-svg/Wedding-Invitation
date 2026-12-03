# របៀបដាក់ guide.html លើ GitHub

## ១. ដាក់ទំព័រណែនាំ (ធ្វើតែប៉ុណ្ណឹងក៏ប្រើបាន)
1. លើកុំព្យូទ័រ បង្កើត folder ឈ្មោះ `guide` ហើយដាក់ `guide.html` (និង `README.md`, `worker.js` បើចង់ទុក) ចូលក្នុងនោះ។
2. បើក repo `Wedding-Invitation` ក្នុង GitHub → **Add file → Upload files** → អូស folder `guide` ទាំងមូលចូល រួចចុច **Commit changes**។ ត្រូវដាក់ folder `guide` នៅជាប់ `index.html` (root)។
3. Upload `index.html` ថ្មី (មានប៊ូតុង «📖 របៀបប្រើ» នៅខាងស្តាំប៊ូតុង «កុំពិបាកធ្វើខ្លួនឯង?») ជំនួសចាស់។
4. រង់ចាំប្រហែល ១–២ នាទី ទំព័រនឹងបើកបានតាម
   `https://konkhmer406424-svg.github.io/Wedding-Invitation/guide/guide.html`

ពេលនេះប៊ូតុង «មានសំណួរទេ? (AI)» នឹងបញ្ជូនអ្នកសួរទៅ Telegram @LTMediakh_bot។ ដើម្បីឲ្យ AI ឆ្លើយពិតៗ ធ្វើជំហានទី ២។

## ២. បើក AI ឆ្លើយសំណួរ (ជាជម្រើស)
`worker.js` ថ្មីនេះជា Cloudflare Worker តែមួយ ដែលធ្វើពីរការងារ៖ `/translate` (បកប្រែ English របស់ Builder ដូចមុន) និង `/chat` (ប្រអប់ «មានសំណួរទេ? (AI)» ក្នុង guide)។ ហៅ `claude-haiku-5-5` ដូចគ្នា។

**បើមាន Worker បកប្រែ (`wib-translate`) ស្រាប់ហើយ (ណែនាំ)**
1. Cloudflare → Worker `wib-translate` → **Edit code** → ជំនួសកូដទាំងអស់ដោយខ្លឹមសារ `worker.js` នេះ → **Deploy**។
2. មិនបាច់បង្កើត Secret ឬ KV ថ្មីទេ (`ANTHROPIC_API_KEY` និង `AI_LIMIT` មានស្រាប់)។ `wib-translate.js` មិនបាច់កែ។
3. `guide.html` ក្នុងកញ្ចប់នេះបានដាក់ `ENDPOINT` ទៅ `https://wib-translate.konkhmer406424.workers.dev/chat` រួចហើយ។ បើ URL Worker របស់អ្នកខុសពីនេះ សូមកែបន្ទាត់ `var ENDPOINT="...";` (ត្រូវបញ្ចប់ដោយ `/chat`)។

**បើអ្នកមាន server AI ផ្សេងស្រាប់**៖ ឲ្យវាទទួល `POST` ជា JSON `{"messages":[{"role":"user","content":"..."}]}` ហើយឆ្លើយ `{"reply":"..."}`។ ដាក់ URL វាក្នុង `ENDPOINT`។ អត្ថបទណែនាំរបស់ AI ស្ថិតក្នុង `worker.js` (`CHAT_SYSTEM`)។

## ៣. សុវត្ថិភាព និងថ្លៃចំណាយ
- កុំដាក់សោ API ក្នុង `guide.html` ឬ GitHub ដាច់ខាត។
- ការត្រួតពិនិត្យ Origin ក្នុង Worker ការពារបានតែ browser ប៉ុណ្ណោះ មនុស្សអាចក្លែងបាន។ សូមកំណត់ **ដែនកំណត់ចំណាយ (spend limit)** លើសោ API ក្នុង Anthropic Console និងបើក **Rate limiting** ក្នុង Cloudflare (WAF → Rate limiting rules)។
- `/chat` កំណត់ចម្លើយអតិបរមា ៦០០ token សំណួរ ៥០០ តួអក្សរ ៤០ សំណួរ/IP/ថ្ងៃ និង ១៥០០ សំណួរ/ថ្ងៃសរុប (កែបាននៅ `CHAT_IP_DAILY_LIMIT`, `CHAT_DAILY_LIMIT` ក្នុង `worker.js`) ដោយប្រើ KV `AI_LIMIT` ដូចគ្នា តែ key ដាច់ដោយឡែក មិនប៉ះកូតាបកប្រែឡើយ។

## ៤. កែអត្ថបទ
- តម្លៃ លក្ខខណ្ឌ និងគោលការណ៍ឯកជនភាព ស្ថិតក្នុង `guide.html` ស្វែងរកពាក្យ `លក្ខខណ្ឌប្រើប្រាស់` ហើយកែ។
- បើកែតម្លៃ ឬច្បាប់ សូមកែក្នុង `worker.js` (ផ្នែក `CHAT_SYSTEM`) ឲ្យដូចគ្នាដែរ មិនដូច្នោះ AI នឹងឆ្លើយតាមព័ត៌មានចាស់។
