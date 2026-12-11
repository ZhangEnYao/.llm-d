// 指南組合矩陣（#guides）的資料與產生方式。改下方的資料表，再執行 node documentation/tools/build.mjs。
// 每列：[指南資料夾, 名稱, 成熟度, 引擎, Prefix 方式, [Flow control, 延遲預測, P/D 分離, KV 卸載, NIXL, KEDA], 編排, 其他元件]
// 中間六欄：used＝使用，partially-used＝部分變體使用。只有一個元素的列是分組標題。
const guides=[
['基礎路由'],
['optimized-baseline','Optimized Baseline','列出','vLLM、SGLang、TRT-LLM、ATOM','近似',['','','','','',''],'Deploy','14 種加速器；TPU 動態切片用 LWS 與 Kueue'],
['predicted-latency-routing','Predicted Latency','列出','vLLM、SGLang','近似',['','used','','','',''],'Deploy','llm-d-latency-predictor；SLO 模式加 admitter'],
['precise-prefix-cache-routing','Precise Prefix Cache','列出','vLLM、SGLang','精確',['','','','','',''],'Deploy','vLLM KV 事件（ZMQ）；render tokenizer 池'],
['KV cache 管理'],
['tiered-prefix-cache','Tiered Prefix Cache','列出','vLLM、SGLang','近似',['','','','used','',''],'Deploy','原生卸載、LMCache 或 Mooncake Store 三選一'],
['p2p-kv-cache-sharing','P2P KV Cache Sharing','實驗','vLLM','精確',['','','','used','used',''],'Deploy','p2p-source-producer；NIXL 走 TCP 或 RDMA'],
['hyperconverged-cephfs','Hyperconverged CephFS','列出','vLLM','近似',['','','','used','',''],'Deploy','Rook-Ceph：HBM → CPU → CephFS'],
['大模型'],
['pd-disaggregation','P/D Disaggregation','列出','vLLM、SGLang','近似',['','','used','','used',''],'DS','可換 Mooncake、MoRI-IO 等傳輸；TPU 子切片用 Kueue'],
['wide-ep','Wide-EP','列出','vLLM','近似',['','','used','','used',''],'DS、LWS','DeepEP（NVIDIA）、MoRI-EP（AMD）、XCCL（Intel）'],
['多模態'],
['multimodal-serving','Multimodal Serving','聚合版列出；E/PD、E/P/D 實驗','vLLM、SGLang','近似',['','','partially-used','','partially-used',''],'Deploy、DS','編碼器快取經 NIXL 傳遞（ECCPU）'],
['omni-serving','Omni Serving','列出','vLLM-Omni、SGLang','',['','','','','',''],'Deploy','語音、影像、影片輸出'],
['Agent 與多輪對話'],
['agentic-api','Agentic API','實驗','vLLM、SGLang','近似',['','','','','',''],'Deploy','agentic-api 與 PostgreSQL'],
['agent-substrate','Agent Substrate','Tier 1 實驗','vLLM','近似',['used','','','used','',''],'Deploy','Agent Substrate、gVisor 沙箱、三個優先權帶'],
['turn-priority-fairness','Turn-Priority Fairness','Tier 2，列於實驗區','vLLM','',['used','','','used','',''],'Deploy','依對話輪數排隊（program-aware-fairness）'],
['thunder-agent','ThunderAgent','Tier 2，列於實驗區','vLLM','',['used','','','used','',''],'Deploy','依每台 KV 用量做 session 准入'],
['營運'],
['flow-control','Flow Control','列出','vLLM','近似',['used','','','','',''],'Deploy','InferenceObjective；優先權帶 100、0、-10'],
['workload-autoscaling','Workload Autoscaling','列出；Kueue 重新平衡為實驗','vLLM','近似',['','','','','','used'],'Deploy','Kueue；Prometheus Adapter 路徑已棄用'],
['fast-model-actuation','Fast Model Actuation','列出','vLLM','',['partially-used','','','','','partially-used'],'launcher','fma-controllers；KEDA 版加上 flow control'],
['pod-snapshot','Pod Snapshot','列出','vLLM、SGLang','近似',['','','','','',''],'Deploy','GKE Pod Snapshot、gVisor、GCS'],
['modelexpress-p2p','ModelExpress P2P','列出','vLLM','',['','','','','used',''],'Deploy','ModelExpress：NIXL 搬的是權重，不是 KV'],
['multi-model-routing','Multi-Model Routing','列出','vLLM','近似',['','','','','',''],'—','需 Gateway 模式；IPP 依 model 選 pool'],
['rollouts','Rollouts','列出','—','',['','','','','',''],'—','InferenceModelRewrite；Blue-Green 需 Gateway 模式'],
['runtime-inventory','Runtime Inventory','列出（僅文件）','—','',['','','','','',''],'—','k8s-aibom 產生 ML-BOM'],
['實驗、批次與其他'],
['multi-cluster-routing','Multi-Cluster Routing','實驗，plugin 為 Alpha','vLLM','',['','','','','',''],'Deploy','hub EPP 以 multicluster plugin 挑叢集'],
['coord-disaggregation','Coordinator Disaggregation','實驗','vLLM','',['','','used','','used',''],'DS','Coordinator 逐階段呼叫 EPP；預設 Istio'],
['batch-serving','Batch Serving','非同步多租戶為 Tier 3','vLLM','',['used','','','','',''],'Deploy','llm-d-batch-gateway、llm-d-async'],
['no-kubernetes-deployment','No-Kubernetes','未列入索引','vLLM','近似',['','','','','',''],'行程','EPP、Envoy、vLLM 以一般行程執行'],
['rl','RL','列出（僅文件）','—','',['','','','','',''],'—','verl、py-inference-scheduler；Ray 或 Slurm'],
];
export function renderGuides(){
const escapeHtml=text=>String(text).replace(/[&<>"']/g,character=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[character]);
let rows='',guideCount=0;
for(const guide of guides){
 if(guide.length===1){rows+=`<tr class="group-heading"><th colspan="11" scope="colgroup">${escapeHtml(guide[0])}</th></tr>\n`;continue}
 guideCount++;const [directory,name,maturity,engines,prefixMode,featureMarks,orchestration,otherComponents]=guide;
 rows+=`<tr><td><a data-source="llm-d:guides/${directory}/README.md">${escapeHtml(name)}</a><small>${escapeHtml(maturity)}</small></td><td class="text-cell">${escapeHtml(engines)}</td><td class="text-cell">${escapeHtml(prefixMode)}</td>${featureMarks.map(mark=>`<td${mark?` class="${mark}"`:''}></td>`).join('')}<td class="text-cell">${escapeHtml(orchestration)}</td><td class="text-cell">${escapeHtml(otherComponents)}</td></tr>\n`;
}
const html=`<section class="wrap" id="guides">
<h2>指南組合：${guideCount} 份指南各自挑了哪些元件</h2>
<div class="row"><div>
<p>llm-d 的「well-lit path」是一份份測過的組合：同一個 router、同一個引擎，換上不同的 plugin 設定與周邊元件，就解決不同的問題。下表依 <code>guides/README.md</code> 的分類列出每份指南用到什麼。幾乎所有指南都預設 standalone 模式（Envoy 與 EPP 同 Pod），Gateway 模式另有分頁或沿用 Optimized Baseline 的步驟。</p>
</div>
<p class="note">● 使用　○ 部分變體使用。Prefix 欄：近似＝EPP 依自己的路由紀錄估計，精確＝依 vLLM 的 KV 事件。編排欄：Deploy＝Deployment，DS＝DisaggregatedSet，LWS＝LeaderWorkerSet。成熟度依 guides/README.md 與各指南 README；只有少數指南寫明 Tier。</p>
</div>
<div class="scroll"><table class="matrix"><thead><tr><th>指南與成熟度</th><th>引擎</th><th>Prefix</th><th>Flow control</th><th>延遲預測</th><th>P/D 分離</th><th>KV 卸載</th><th>NIXL</th><th>KEDA</th><th>編排</th><th>其他元件</th></tr></thead><tbody>
${rows}</tbody></table></div>
<div class="row"><div>
<p>幾個看得出的模式：<b>P/D 與 Wide-EP 都配 NIXL 與 DisaggregatedSet</b>（Intel XPU 的 Wide-EP 改用 LWS），因為兩階段需要搬 KV、兩種角色需要一起版本化上線；<b>多輪 agent 類指南（Agent Substrate、Turn-Priority、ThunderAgent）都疊上 flow control 與 KV 卸載</b>，因為多輪對話的前綴要留得住、長任務不能餓死短請求；<b>KEDA 只出現在 Workload Autoscaling 與 Fast Model Actuation</b>，其餘指南的副本數是固定的。</p>
<p><code>guides/recipes/</code> 是這些指南共用的零件：gateway（agentgateway、Envoy AI Gateway、Istio、NGINX、GKE；kgateway 已棄用）、router 的 base 與功能疊加（agentgateway proxy、監控、追蹤、<code>peakPrefillThroughput</code> 校準）、模型伺服器的單機、多機與 P/D 基底，以及觀測與 KEDA 元件。<code>guides/models/</code> 則是針對特定大模型調好的配方：DeepSeek-V4（GB200 NVL72 wide-EP）、GLM-5.2、Kimi-K3.1（NIXL 加 Mooncake Store）、Nemotron-3 Ultra、Qwen3.5-397B（TPU 7x）。</p>
</div></div>
</section>
`;
return html;
}
