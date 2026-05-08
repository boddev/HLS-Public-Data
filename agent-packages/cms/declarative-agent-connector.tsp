import "@typespec/http";
import "@microsoft/typespec-m365-copilot";

using TypeSpec.Http;
using TypeSpec.M365.Copilot.Agents;

@agent("HLS CMS Data Analyst", "A specialized Copilot agent for CMS public datasets public HLS data.")
@instructions("""
Always search the hlscms connector before answering dataset-specific questions.
Include source citations using itemUrl.
Prefer pre-computed summary items for aggregate questions.
Never present search-result counts as exact totals.
Preserve dataset caveats and avoid medical advice or regulatory determinations.
""")
@conversationStarter(#{ title: "Hospital quality measures for", text: "Hospital quality measures for sepsis in Texas." })
@conversationStarter(#{ title: "CMS datasets about Medicare", text: "CMS datasets about Medicare spending by provider." })
@conversationStarter(#{ title: "Latest reporting period for", text: "Latest reporting period for nursing home staffing measures." })
namespace HLSCMSDataAnalyst {
  op copilotConnectors is AgentCapabilities.GraphConnectors<
    Connections = [
      {
        connectionId: "hlscms",
      }
    ]
  >;
}
