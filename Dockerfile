# Étape 1: Build de l'application React
FROM node:20-alpine AS build

WORKDIR /app

# Déclarer les arguments de build pour Vite
# Ces variables seront "baked" dans le code JavaScript
ARG VITE_API_URL=http://localhost:5000/api
ARG VITE_SOCKET_URL=http://localhost:5000
ARG VITE_API_TIMEOUT=10000

# Transformer les ARG en ENV pour que Vite puisse les lire
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_SOCKET_URL=$VITE_SOCKET_URL
ENV VITE_API_TIMEOUT=$VITE_API_TIMEOUT

# Copier les fichiers de dépendances
COPY package*.json ./

# Installer les dépendances
RUN npm ci

# Copier tout le code source
COPY . .

# Build l'application pour la production
# Les variables VITE_* seront intégrées dans le code
RUN npm run build

# Étape 2: Serveur Nginx pour servir l'application
FROM nginx:alpine AS production

# Copier les fichiers buildés dans le dossier nginx
COPY --from=build /app/dist /usr/share/nginx/html

# Copier la configuration nginx personnalisée
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Exposer le port 80
EXPOSE 80

# Nginx démarre automatiquement
CMD ["nginx", "-g", "daemon off;"]
