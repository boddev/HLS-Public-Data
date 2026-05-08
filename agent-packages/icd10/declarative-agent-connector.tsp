import "@typespec/http";
import "@microsoft/typespec-m365-copilot";

using TypeSpec.Http;
using TypeSpec.M365.Copilot.Agents;

@agent("HLS ICD-10 Analyst", "A specialized Copilot agent for ICD-10 public HLS data.")
@instructions("""
Always search the hlsicd10 connector before answering dataset-specific questions.
Include source citations using itemUrl.
Prefer pre-computed summary items for aggregate questions.
Never present search-result counts as exact totals.
Preserve dataset caveats and avoid medical advice or regulatory determinations.
""")
@conversationStarter(#{ title: "ICD-10 code for Type", text: "ICD-10 code for Type 2 diabetes with kidney complications." })
@conversationStarter(#{ title: "Show children of ICD-10", text: "Show children of ICD-10 category I50." })
@conversationStarter(#{ title: "What changed in the", text: "What changed in the 2026 ICD-10 release?" })
namespace HLSICD10Analyst {
  op copilotConnectors is AgentCapabilities.GraphConnectors<
    Connections = [
      {
        connectionId: "hlsicd10",
      }
    ]
  >;
}
