import "@typespec/http";
import "@microsoft/typespec-m365-copilot";

using TypeSpec.Http;
using TypeSpec.M365.Copilot.Agents;

@agent("HLS Provider Registry Analyst", "A specialized Copilot agent for NPI / NPPES public HLS data.")
@instructions("""
Always search the hlsnpi connector before answering dataset-specific questions.
Include source citations using itemUrl.
Prefer pre-computed summary items for aggregate questions.
Never present search-result counts as exact totals.
Preserve dataset caveats and avoid medical advice or regulatory determinations.
""")
@conversationStarter(#{ title: "Find cardiologists in Seattle", text: "Find cardiologists in Seattle with their NPI." })
@conversationStarter(#{ title: "What is the taxonomy", text: "What is the taxonomy for NPI 1234567890?" })
@conversationStarter(#{ title: "Organizations named example health", text: "Organizations named example health in Ohio." })
namespace HLSProviderRegistryAnalyst {
  op copilotConnectors is AgentCapabilities.GraphConnectors<
    Connections = [
      {
        connectionId: "hlsnpi",
      }
    ]
  >;
}
