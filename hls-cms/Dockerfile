FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY tsconfig.base.json ./
COPY packages ./packages
COPY hls-cms ./hls-cms
RUN npm install
RUN npm run build -w @hls-connectors/common && npm run build -w hls-cms

FROM mcr.microsoft.com/azure-functions/node:4-node20
ENV AzureWebJobsScriptRoot=/home/site/wwwroot \
    AzureWebJobsFeatureFlags=EnableWorkerIndexing \
    FUNCTIONS_WORKER_RUNTIME=node \
    AzureFunctionsJobHost__Logging__Console__IsEnabled=true
WORKDIR /home/site/wwwroot
COPY --from=build /app/hls-cms/dist ./dist
COPY --from=build /app/hls-cms/host.json ./
COPY --from=build /app/hls-cms/package.json ./
COPY --from=build /app/packages ./packages
COPY --from=build /app/node_modules ./node_modules
