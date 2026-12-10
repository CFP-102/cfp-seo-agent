import { videoRecipes } from "./videoRecipes.js";
import { shootDayPlan } from "./shootPlan.js";
import { videoProjectPlan } from "./projectPlan.js";
import { shootLocationCheck } from "./shootLocationCheck.js";
import { contentMonthPlan } from "./contentMonthPlan.js";
import { contentPlanShift } from "./contentShift.js";
import { openDataSearch } from "./openDataSearch.js";
import { websiteCheck } from "./websiteCheck.js";
import { websiteContent, websiteChanges } from "./websiteContent.js";
import { regionalData } from "./regionalData.js";
import { weatherForecast } from "./weatherForecast.js";
import { dnsCheck } from "./dnsCheck.js";
import { businessProfile } from "./businessProfile.js";
import { backlinksSummary } from "./backlinksSummary.js";
import { lighthouse } from "./lighthouse.js";
import { youtubeSearch } from "./youtubeSearch.js";
import { googleAiMode } from "./googleAiMode.js";
import { chatgptAnswer } from "./chatgptAnswer.js";
import { publicHolidays } from "./publicHolidays.js";
import { exchangeRates } from "./exchangeRates.js";
import { vatCheck } from "./vatCheck.js";
import { domainProfile } from "./domainProfile.js";
import { usMarketSize } from "./usMarketSize.js";
import { aiKeywordDemand } from "./aiKeywordDemand.js";
import { competitors } from "./competitors.js";
import { googleSerp } from "./googleSerp.js";
import { bingSerp } from "./bingSerp.js";
import { domainTechnologies } from "./domainTechnologies.js";
import { googleTrends } from "./googleTrends.js";
import { localBusiness } from "./localBusiness.js";
import { pageAudit } from "./pageAudit.js";
import { imageSearch } from "./imageSearch.js";
import { keywordsForSite } from "./keywordsForSite.js";
import { newsSearch } from "./newsSearch.js";
import { trafficEstimate } from "./trafficEstimate.js";
import { localMarketCheck } from "./localMarketCheck.js";
import { keywordGap } from "./keywordGap.js";
import { keywordIdeas } from "./keywordIdeas.js";
import { keywordMetrics } from "./keywordMetrics.js";
import { domainOverview } from "./domainOverview.js";
import { keywordDifficulty } from "./keywordDifficulty.js";
import { rankedKeywords } from "./rankedKeywords.js";
import { searchIntent } from "./searchIntent.js";
import type { ServiceDefinition } from "./types.js";

/** All implemented adapters, including switched-off ones. Add a new adapter here and in src/config/services.ts. */
export const ALL_SERVICES: ServiceDefinition[] = [keywordMetrics, keywordIdeas, googleSerp, competitors, searchIntent, aiKeywordDemand, rankedKeywords, keywordDifficulty, domainOverview, keywordGap, googleTrends, localBusiness, bingSerp, pageAudit, domainTechnologies, keywordsForSite, trafficEstimate, newsSearch, imageSearch, localMarketCheck, websiteContent, websiteChanges, regionalData, websiteCheck, dnsCheck, weatherForecast, businessProfile, backlinksSummary, lighthouse, youtubeSearch, googleAiMode, chatgptAnswer, publicHolidays, exchangeRates, vatCheck, domainProfile, usMarketSize, openDataSearch, contentMonthPlan, contentPlanShift, shootDayPlan, videoProjectPlan, videoRecipes, shootLocationCheck];

/** Services that are offered: switched-off ones (enabled: false in src/config/services.ts) get no route, MCP tool, 402 or catalog entry. */
export const SERVICES: ServiceDefinition[] = ALL_SERVICES.filter((s) => s.enabled);

export function findService(id: string): ServiceDefinition | undefined {
  return SERVICES.find((s) => s.id === id);
}
