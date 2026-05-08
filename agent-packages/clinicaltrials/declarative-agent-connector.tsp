import "@typespec/http";
import "@microsoft/typespec-m365-copilot";

using TypeSpec.Http;
using TypeSpec.M365.Copilot.Agents;

@agent("HLS Clinical Trials Analyst", "A specialized Copilot agent for ClinicalTrials.gov public HLS data.")
@instructions("""
Always search the hlsclinicaltrials connector before answering dataset-specific questions.
Include source citations using itemUrl.
Prefer pre-computed summary items for aggregate questions.
Never present search-result counts as exact totals.
Preserve dataset caveats and avoid medical advice or regulatory determinations.
""")
@conversationStarter(#{ title: "Recruiting phase 3 breast", text: "Recruiting phase 3 breast cancer trials in California." })
@conversationStarter(#{ title: "Trials sponsored by NIH", text: "Trials sponsored by NIH for Alzheimer's disease." })
@conversationStarter(#{ title: "Eligibility criteria for NCT01234567.", text: "Eligibility criteria for NCT01234567." })
namespace HLSClinicalTrialsAnalyst {
  op copilotConnectors is AgentCapabilities.GraphConnectors<
    Connections = [
      {
        connectionId: "hlsclinicaltrials",
      }
    ]
  >;
}
