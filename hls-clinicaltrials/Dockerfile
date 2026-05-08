FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY tsconfig.base.json ./
COPY packages ./packages
COPY hls-clinicaltrials ./hls-clinicaltrials
RUN npm install
RUN npm run build -w @hls-connectors/common && npm run build -w hls-clinicaltrials

FROM mcr.microsoft.com/azure-functions/node:4-node20
ENV AzureWebJobsScriptRoot=/home/site/wwwroot \
    AzureWebJobsFeatureFlags=EnableWorkerIndexing \
    FUNCTIONS_WORKER_RUNTIME=node \
    AzureFunctionsJobHost__Logging__Console__IsEnabled=true
WORKDIR /home/site/wwwroot
COPY --from=build /app/hls-clinicaltrials/dist ./dist
COPY --from=build /app/hls-clinicaltrials/host.json ./
COPY --from=build /app/hls-clinicaltrials/package.json ./
COPY --from=build /app/packages ./packages
COPY --from=build /app/node_modules ./node_modules
