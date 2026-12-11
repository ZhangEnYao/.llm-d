// 硬體支援表（#hardware）的資料與產生方式。改下方的資料表，再執行 node documentation/tools/build.mjs。
// 每列：[加速器, 指南數, 引擎映像, KV 傳輸與 all-to-all, 裝置與網路]
const accelerators=[
['NVIDIA GPU',18,'vLLM、SGLang、TensorRT-LLM、vLLM-Omni','NixlConnector＋UCX（預設）；Mooncake；Wide-EP 用 DeepEP','nvidia.com/gpu 或 DRA；RDMA 依雲端：GKE 的 DRANET、CoreWeave 的 rdma/ib、OpenShift 的 roce_gdr'],
['AMD ROCm',7,'vLLM、SGLang、ATOM、vLLM-Omni','NixlConnector 或 MoRIIOConnector；Wide-EP 用 MoRI-EP','amd.com/gpu'],
['Intel XPU',9,'vLLM、SGLang','NixlConnector＋UCX；Wide-EP 用 XCCL（oneCCL）','DRA gpu.intel.com；RDMA 經 DRANET 與 Intel Network Operator'],
['Google TPU',7,'vLLM TPU、vLLM-TorchTPU、SGLang TPU','tpu_inference 的 TPUConnector 系列，走 ICI、DCN','google.com/tpu；動態切片經 Kueue'],
['Rebellions NPU',5,'rbln-serve（vLLM 外掛平台）','RblnNixlConnector，RoCE VF','RBLN NPU Operator、DRA npu.rebellions.ai、DRANET'],
['x86 CPU',2,'vLLM CPU、SGLang Xeon','無（沒有 P/D overlay）','每副本 64 核、64 GiB'],
['海光 BW1000',2,'SGLang','SGLang Mooncake，RoCE','hygon.com/hcunum、HAMi 排程器'],
['沐曦 C500X',2,'vLLM（HAMi 映像）','NIXL，TCP','metax-tech.com/gpu'],
['天數智芯 BI-V150',2,'vLLM','IluNixlConnector＋UCX','iluvatar.com/gpu'],
['壁仞 166M',2,'vLLM','NIXL，RDMA，KV buffer 在 CPU','birentech.com/gpu、rdma/ib'],
['摩爾線程 S5000',2,'vLLM、SGLang','MooncakeConnector；SGLang 的 MoE 用 DeepEP','mthreads.com/gpu、rdma'],
['燧原 S60',1,'vLLM（TopsRider）','無','DRA gcu.gcu-dra.enflame.com'],
];
export function renderHardware(){
const escapeHtml=text=>String(text).replace(/[&<>"']/g,character=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[character]);
const largestGuideCount=Math.max(...accelerators.map(accelerator=>accelerator[1]));
const rows=accelerators.map(([name,guideCount,engines,keyValueTransfer,devicesAndNetwork])=>`<tr><td>${escapeHtml(name)}</td><td class="guide-count"><span class="bar"><i style="width:${Math.round(guideCount/largestGuideCount*100)}%"></i></span>${guideCount}</td><td>${escapeHtml(engines)}</td><td>${escapeHtml(keyValueTransfer)}</td><td>${escapeHtml(devicesAndNetwork)}</td></tr>`).join('\n');
const html=`<section class="wrap" id="hardware">
<h2>硬體：router 只有一份，差異都在模型伺服器的 overlay</h2>
<div class="row"><div>
<p>每份指南的目錄結構說明了 llm-d 怎麼支援這麼多種加速器：<code>router/</code> 只有一份設定，<code>modelserver/</code> 底下才依加速器分資料夾。EPP 看的是 OpenAI API、Prometheus 指標與 KV 事件這些共通介面，所以換硬體時要換的只有三樣：引擎映像、KV 傳輸後端、裝置與網路的申請方式。</p>
</div>
<p class="note">指南數依各指南 <code>modelserver/</code> 下的加速器資料夾計算（共 ${accelerators.length} 種）。AWS 是 NVIDIA 加 EFA，在 P/D 指南以 <code>backends: ["LIBFABRIC"]</code> 的 overlay 提供。Intel Gaudi 目前沒有支援，只出現在範本的假想例子。</p>
</div>
<div class="wide"><table class="stack"><thead><tr><th>加速器</th><th>支援的指南數</th><th>引擎</th><th>KV 傳輸與 all-to-all</th><th>裝置與網路</th></tr></thead><tbody>
${rows}
</tbody></table></div>
<div class="row"><p>每份含模型伺服器設定的指南都支援 NVIDIA；AMD、Intel XPU、TPU 涵蓋主要的路由、KV 與 P/D 指南；其餘國產加速器多半只到 Optimized Baseline 與 P/D 兩份。KV 傳輸的選擇大致跟著硬體走：NVIDIA 與 Intel 用 NIXL 加 UCX，AMD 可改用 MoRI-IO，TPU 用 tpu_inference 自己的 connector，部分國產卡用 Mooncake 或各自的 NIXL 分支。</p></div>
</section>
`;
return html;
}
