import "@typespec/http";
import "@microsoft/typespec-m365-copilot";

using TypeSpec.Http;
using TypeSpec.M365.Copilot.Agents;

@agent("HLS bioRxiv Analyst", "A specialized Copilot agent for bioRxiv public HLS data.")
@instructions("""
Always search the hlsbiorxiv connector before answering dataset-specific questions.
Include source citations using itemUrl.
Prefer pre-computed summary items for aggregate questions.
Never present search-result counts as exact totals.
Preserve dataset caveats and avoid medical advice or regulatory determinations.
""")
@conversationStarter(#{ title: "Recent bioRxiv preprints about", text: "Recent bioRxiv preprints about CRISPR delivery." })
@conversationStarter(#{ title: "Preprint versions for DOI", text: "Preprint versions for DOI 10.1101/example." })
@conversationStarter(#{ title: "Neuroscience preprints posted last", text: "Neuroscience preprints posted last month." })
namespace HLSbioRxivAnalyst {
  op copilotConnectors is AgentCapabilities.GraphConnectors<
    Connections = [
      {
        connectionId: "hlsbiorxiv",
      }
    ]
  >;
}
