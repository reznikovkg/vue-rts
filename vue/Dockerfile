FROM node:22-slim

WORKDIR /vue
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY . .

EXPOSE 5173
CMD ["npm", "run", "devhost"]
