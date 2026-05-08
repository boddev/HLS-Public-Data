import "@typespec/http";
import "@microsoft/typespec-m365-copilot";

using TypeSpec.Http;
using TypeSpec.M365.Copilot.Agents;

@agent("HLS PubMed Analyst", "A specialized Copilot agent for PubMed public HLS data.")
@instructions("""
Always search the hlspubmed connector before answering dataset-specific questions.
Include source citations using itemUrl.
Prefer pre-computed summary items for aggregate questions.
Never present search-result counts as exact totals.
Preserve dataset caveats and avoid medical advice or regulatory determinations.
""")
@conversationStarter(#{ title: "Recent PubMed articles about", text: "Recent PubMed articles about GLP-1 and cardiovascular outcomes." })
@conversationStarter(#{ title: "Find randomized controlled trials", text: "Find randomized controlled trials on melanoma immunotherapy." })
@conversationStarter(#{ title: "Abstract for PMID 12345678.", text: "Abstract for PMID 12345678." })
namespace HLSPubMedAnalyst {
  op copilotConnectors is AgentCapabilities.GraphConnectors<
    Connections = [
      {
        connectionId: "hlspubmed",
      }
    ]
  >;
}
