FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY packages ./packages
COPY hls-pubmed ./hls-pubmed
RUN npm install
RUN npm run build -w @hls-connectors/common && npm run build -w hls-pubmed

FROM mcr.microsoft.com/azure-functions/node:4-node20
ENV AzureWebJobsScriptRoot=/home/site/wwwroot \
    AzureFunctionsJobHost__Logging__Console__IsEnabled=true
WORKDIR /home/site/wwwroot
COPY --from=build /app/hls-pubmed/dist ./dist
COPY --from=build /app/hls-pubmed/host.json ./
COPY --from=build /app/hls-pubmed/package.json ./
COPY --from=build /app/node_modules ./node_modules
