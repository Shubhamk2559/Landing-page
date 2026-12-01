FROM node:20-alpine
WORKDIR /app
COPY server.js page.css home.jpg ./
ENV NODE_ENV=production DATA_DIR=/data PORT=3000
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 3000
CMD ["node", "server.js"]
