FROM node:22
WORKDIR /app

# Install CA certificates and copy Fortinet CA
RUN apt-get update && apt-get install -y ca-certificates && rm -rf /var/lib/apt/lists/*
COPY Fortinet_CA_SSL.cer /usr/local/share/ca-certificates/Fortinet_CA_SSL.crt
RUN update-ca-certificates

# Tell Node.js/Prisma to use the extra CA certificate
ENV NODE_EXTRA_CA_CERTS=/usr/local/share/ca-certificates/Fortinet_CA_SSL.crt

COPY package*.json ./
RUN rm -f package-lock.json && npm install
COPY . .
RUN npm run build
EXPOSE 5173
CMD ["npm", "start"]

