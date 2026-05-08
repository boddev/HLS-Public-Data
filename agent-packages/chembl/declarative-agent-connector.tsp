import "@typespec/http";
import "@microsoft/typespec-m365-copilot";

using TypeSpec.Http;
using TypeSpec.M365.Copilot.Agents;

@agent("HLS ChEMBL Analyst", "A specialized Copilot agent for ChEMBL public HLS data.")
@instructions("""
Always search the hlschembl connector before answering dataset-specific questions.
Include source citations using itemUrl.
Prefer pre-computed summary items for aggregate questions.
Never present search-result counts as exact totals.
Preserve dataset caveats and avoid medical advice or regulatory determinations.
""")
@conversationStarter(#{ title: "Compounds active against EGFR", text: "Compounds active against EGFR in ChEMBL." })
@conversationStarter(#{ title: "Mechanism of action for", text: "Mechanism of action for imatinib." })
@conversationStarter(#{ title: "Assays measuring IC50 for", text: "Assays measuring IC50 for target CHEMBL203." })
namespace HLSChEMBLAnalyst {
  op copilotConnectors is AgentCapabilities.GraphConnectors<
    Connections = [
      {
        connectionId: "hlschembl",
      }
    ]
  >;
}
