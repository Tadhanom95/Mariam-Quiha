FROM node:18-alpine
WORKDIR /usr/src/app

# Install dependencies
COPY package.json package-lock.json* ./
RUN npm ci --production

# Copy app files
COPY . .

# Ensure uploads dir exists
RUN mkdir -p uploads/images && chown -R node:node uploads

EXPOSE 3000
USER node
CMD [ "node", "server.js" ]
