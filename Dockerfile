FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY index.html ./
COPY scripts/ ./scripts/
COPY src/ ./src/
COPY public/ ./public/
RUN npm run build

FROM node:22-bookworm-slim
ENV NODE_ENV=production HOST=0.0.0.0 PORT=5184 LEAD_DIRECTORY=/var/lib/prime/leads
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && mkdir -p /var/lib/prime/leads && chown -R node:node /var/lib/prime
COPY --from=build /app/dist ./dist
COPY --from=build /app/public/blog.json ./public/blog.json
COPY server.mjs ./
COPY lib/ ./lib/
COPY --from=build /app/lib/site-routes.json ./lib/site-routes.json
USER node
EXPOSE 5184
VOLUME ["/var/lib/prime/leads"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/ready').then(r=>r.json()).then(v=>process.exit(v.ready?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.mjs"]
