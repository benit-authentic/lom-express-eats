<div align="center">
  <h1>🍽️ Lom Express Eats</h1>
  <p><strong>Plateforme de livraison de repas en temps réel</strong></p>
  
  [![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue?logo=typescript)](https://www.typescriptlang.org/)
  [![React](https://img.shields.io/badge/React-18-61dafb?logo=react)](https://reactjs.org/)
  [![Vite](https://img.shields.io/badge/Vite-5-646cff?logo=vite)](https://vitejs.dev/)
  [![Socket.io](https://img.shields.io/badge/Socket.io-4-010101?logo=socket.io)](https://socket.io/)
  [![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
</div>

---

## 📋 Table des matières

- [À propos](#-à-propos)
- [Fonctionnalités](#-fonctionnalités)
- [Technologies](#-technologies)
- [Prérequis](#-prérequis)
- [Installation](#-installation)
- [Configuration](#-configuration)
- [Scripts disponibles](#-scripts-disponibles)
- [Structure du projet](#-structure-du-projet)
- [API & WebSocket](#-api--websocket)
- [Contribution](#-contribution)
- [License](#-license)

---

## 🎯 À propos

**Lom Express Eats** est une solution web de commande et de livraison de repas, pensée pour être personnalisée et déployée indépendamment par différents restaurants. Ce dépôt contient le frontend d'un socle applicatif réutilisable : commandes, menus, clients, suivi des livraisons en temps réel et fidélité.

Chaque déploiement est configuré pour le restaurant concerné et se connecte à son API backend. Le backend associé est disponible dans le dépôt [backend_lomeresto](https://github.com/benit-authentic/backend_lomeresto).

[Voir la démo en ligne](https://lom-express-eats.vercel.app)

### Cas d'usage

- **Clients** : Commander des repas, suivre la livraison en temps réel, accumuler des points de fidélité
- **Restaurant** : Gérer le menu, recevoir et traiter les commandes, suivre les statistiques
- **Administrateurs** : Modération utilisateurs, gestion des zones, programme de fidélité

---

## ✨ Fonctionnalités

### 🛒 Côté Client

- 🍕 **Menu interactif** avec catégories et filtres
- 🛍️ **Panier intelligent** avec calcul automatique des frais de livraison
- 📍 **Livraison GPS** ou sélection manuelle de zone
- 📱 **Suivi en temps réel** des commandes avec notifications sonores
- 🗺️ **Tracking GPS du livreur** (position mise à jour toutes les 5 min)
- ⭐ **Programme de fidélité** avec accumulation de points
- 🔔 **Notifications WebSocket** instantanées

### 🏪 Côté Restaurant/Admin

- 📊 **Dashboard complet** avec statistiques (CA, commandes, clients)
- 🍽️ **Gestion du menu** (CRUD items, disponibilité, images Cloudinary)
- 📦 **Gestion des commandes** avec workflow (pending → accepted → ready → delivering → delivered)
- 🗺️ **Gestion des zones** de livraison avec tarifs personnalisés
- 👥 **Modération utilisateurs** (ban/unban, statistiques)
- 🚚 **Gestion des livreurs** (création comptes, liste des drivers)
- 🏆 **Leaderboard** du programme de fidélité avec réinitialisation saisonnière
- 📄 **Export PDF** des commandes
- 🔔 **Alertes sonores** pour nouvelles commandes

### 🚚 Côté Livreur (Nouveau !)

- 📋 **Dashboard livreur** avec commandes disponibles et en cours
- ✋ **Prise de commande** en self-service (FIFO - First In First Out)
- 📍 **GPS tracking automatique** (toutes les 5 minutes pendant livraison)
- 🗺️ **Navigation Google Maps** intégrée avec itinéraire
- 📞 **Contact client** (téléphone clickable)
- 🔔 **Notifications temps réel** (nouvelles commandes, commandes prises)
- 🎯 **Workflow complet** : prendre → démarrer → livrer

### 🔐 Sécurité & Auth

- 🔑 **Authentification JWT** avec refresh tokens
- 👤 **4 rôles** : `client`, `restaurant`, `admin`, `delivery-driver`
- 🛡️ **Routes protégées** avec vérification de rôle
- 🔒 **Persistance** du state d'authentification (Zustand + localStorage)

---

## 🛠️ Technologies

### Frontend

| Technologie | Version | Usage |
|------------|---------|-------|
| **React** | 18.3 | UI framework |
| **TypeScript** | 5.5 | Typage statique |
| **Vite** | 5.4 | Build tool & dev server |
| **Tailwind CSS** | 3.4 | Styling |
| **shadcn/ui** | Latest | Composants UI |
| **Zustand** | 4.5 | State management |
| **React Router** | 6.26 | Routing |
| **Socket.io Client** | 4.7 | WebSocket temps réel |
| **Axios** | 1.7 | HTTP client |
| **Lucide React** | Latest | Icônes |

### Backend (Séparé)

- Node.js + Express
- MongoDB + Mongoose
- Socket.io serveur
- JWT authentication
- Cloudinary (upload images)

---

## 📦 Prérequis

- **Node.js** >= 18.x ([installer avec nvm](https://github.com/nvm-sh/nvm))
- **npm** >= 9.x
- **Backend API** en cours d'exécution sur `http://localhost:5000`

---

## 🚀 Installation

### 1. Cloner le repository

```bash
git clone https://github.com/benit-authentic/lom-express-eats.git
cd lom-express-eats
```

### 2. Installer les dépendances

```bash
npm install
```

### 3. Configurer les variables d'environnement

Copiez le modèle, puis adaptez les URL à votre environnement :

```bash
cp .env.example .env
```

Les variables préfixées par `VITE_` sont intégrées au code livré au navigateur : elles ne doivent contenir aucun mot de passe, clé privée ou autre secret. Le fichier `.env` local est ignoré par Git.

### 4. Démarrer le serveur de développement

```bash
npm run dev
```

L'application sera accessible sur **http://localhost:5173**

---

## ⚙️ Configuration

### Variables d'environnement

| Variable | Description | Requis | Défaut |
|----------|-------------|--------|--------|
| `VITE_API_URL` | URL de l'API backend | ✅ | `http://localhost:5000/api` |
| `VITE_SOCKET_URL` | URL du serveur Socket.io | ✅ | `http://localhost:5000` |
| `VITE_API_TIMEOUT` | Timeout des requêtes API (ms) | ❌ | `10000` |

### Comptes de test

#### Client
```
Téléphone : +22888888888
(Créé lors de la première connexion)
```

#### Restaurant/Admin
```
Configuré dans le backend
```

---

## 📜 Scripts disponibles

```bash
# Développement avec hot reload
npm run dev

# Build de production
npm run build

# Prévisualiser le build de production
npm run preview

# Linter (ESLint)
npm run lint

# Tests (Vitest)
npm run test

# Tests en mode watch
npm run test:watch

# Coverage des tests
npm run test:coverage
```

---

## 📁 Structure du projet

```
lom-express-eats/
├── public/              # Assets statiques
│   └── robots.txt
├── src/
│   ├── api/            # Services API
│   │   ├── axios.ts           # Configuration Axios
│   │   ├── auth.service.ts    # Auth endpoints
│   │   ├── menu.service.ts    # Menu endpoints
│   │   ├── orders.service.ts  # Orders endpoints
│   │   └── other.services.ts  # Admin/zones endpoints
│   ├── assets/         # Images, fonts
│   ├── components/     # Composants React
│   │   ├── ui/                # shadcn/ui components
│   │   ├── CartSummary.tsx
│   │   ├── Header.tsx
│   │   ├── MenuCard.tsx
│   │   ├── OrderCard.tsx
│   │   ├── ProtectedRoute.tsx
│   │   ├── MenuManagement.tsx
│   │   ├── ZonesManagement.tsx
│   │   ├── UsersManagement.tsx
│   │   └── LeaderboardView.tsx
│   ├── hooks/          # Custom hooks
│   │   ├── use-mobile.tsx
│   │   └── use-toast.ts
│   ├── lib/            # Utilitaires
│   │   ├── utils.ts
│   │   └── notification-sound.ts
│   ├── pages/          # Pages/Routes
│   │   ├── Index.tsx          # Landing page
│   │   ├── Login.tsx          # Authentification
│   │   ├── Menu.tsx           # Catalogue
│   │   ├── Cart.tsx           # Panier & checkout
│   │   ├── MyOrders.tsx       # Suivi commandes (client)
│   │   ├── Dashboard.tsx      # Dashboard admin/restaurant
│   │   └── NotFound.tsx
│   ├── socket/         # WebSocket
│   │   └── socket.ts          # Socket.io client
│   ├── stores/         # State management (Zustand)
│   │   ├── authStore.ts
│   │   └── cartStore.ts
│   ├── test/           # Tests
│   │   ├── setup.ts
│   │   └── example.test.ts
│   ├── types/          # TypeScript types
│   │   └── index.ts
│   ├── App.tsx         # Composant racine
│   ├── main.tsx        # Point d'entrée
│   └── index.css       # Styles globaux
├── .env.example        # Template variables d'env
├── .gitignore
├── components.json     # Config shadcn/ui
├── eslint.config.js    # Config ESLint
├── package.json
├── postcss.config.js
├── tailwind.config.ts  # Config Tailwind
├── tsconfig.json       # Config TypeScript
├── vite.config.ts      # Config Vite
└── vitest.config.ts    # Config Vitest
```

---

## 🔌 API & WebSocket

### API REST Endpoints

Le frontend communique avec le backend [backend_lomeresto](https://github.com/benit-authentic/backend_lomeresto). En local, sa documentation interactive est disponible sur `http://localhost:5000/api-docs`.

**Authentification**
- `POST /api/auth/login` - Connexion
- `POST /api/auth/refresh` - Refresh token

**Menu**
- `GET /api/menu` - Liste des items
- `POST /api/menu` - Créer item (admin)
- `PATCH /api/menu/:id` - Modifier item (admin)
- `DELETE /api/menu/:id` - Supprimer item (admin)

**Commandes**
- `POST /api/orders` - Créer commande
- `GET /api/orders` - Liste commandes (restaurant)
- `GET /api/orders/my-orders` - Mes commandes (client)
- `PATCH /api/orders/:id/status` - Modifier statut (restaurant)

**Zones & Admin**
- `GET /api/zones` - Liste zones
- `POST /api/zones` - Créer zone (admin)
- `GET /api/users` - Liste utilisateurs (admin)
- `GET /api/stats/dashboard` - Statistiques (admin)

### WebSocket Events

Les événements WebSocket sont émis par l'API du backend associé :

**Salles (Rooms)**
- `customer-{userId}` : Notifications client
- `restaurant-owner-{ownerId}` : Notifications restaurant

**Événements**
- `newOrder` → Restaurant (nouvelle commande)
- `orderStatusUpdate` → Client (changement statut)
- `loyaltyPointsUpdate` → Client (points gagnés)
- `menuItemUpdate` → Restaurant (disponibilité item)

---

## 👨‍💻 Contribution

Les contributions sont les bienvenues ! Veuillez suivre ces étapes :

1. **Fork** le projet
2. **Créer** une branche (`git checkout -b feature/AmazingFeature`)
3. **Commit** vos changements (`git commit -m 'Add: Amazing feature'`)
4. **Push** vers la branche (`git push origin feature/AmazingFeature`)
5. **Ouvrir** une Pull Request

### Conventions de code

- **ESLint** : Respecter la config (`.eslintrc`)
- **TypeScript** : Typage strict activé
- **Commits** : Format conventionnel (`feat:`, `fix:`, `docs:`, etc.)
- **Tests** : Ajouter des tests pour les nouvelles fonctionnalités

---

## 📄 License

Ce dépôt ne contient pas de fichier de licence. Sa visibilité publique ne constitue pas une autorisation de réutilisation ou de redistribution.

---

## 📞 Contact & Support

- **Issues** : [GitHub Issues](https://github.com/benit-authentic/lom-express-eats/issues)
- **Backend associé** : [backend_lomeresto](https://github.com/benit-authentic/backend_lomeresto)

---

<div align="center">
  <p>Développé avec ❤️ pour le marché togolais</p>
  <p>⭐ N'oubliez pas de star le projet si vous l'aimez !</p>
</div>
