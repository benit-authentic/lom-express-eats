# 🎨 Guide Frontend - Lomé Food Express

> **Guide complet pour développer le frontend** connecté à l'API Lomé Food Express  
> **Dernière mise à jour** : 29 janvier 2026

---

## 📋 Table des matières

1. [Vue d'ensemble](#-vue-densemble)
2. [Configuration initiale](#%EF%B8%8F-configuration-initiale)
3. [Authentification](#-authentification)
4. [Endpoints API](#-endpoints-api)
5. [Schémas de données](#-schémas-de-données)
6. [WebSocket (temps réel)](#-websocket-temps-réel)
7. [Gestion des erreurs](#-gestion-des-erreurs)
8. [Bonnes pratiques](#-bonnes-pratiques)

---

## 🌟 Vue d'ensemble

### Architecture Backend

- **URL de base** : `http://localhost:5000/api`
- **Authentification** : JWT Bearer Token
- **Format** : JSON
- **Temps réel** : Socket.io sur `http://localhost:5000`
- **Documentation interactive** : `http://localhost:5000/api-docs`

### Rôles utilisateurs

| Rôle | Description | Permissions |
|------|-------------|-------------|
| **client** | Utilisateur normal | Commander, gérer son profil, voir ses points |
| **restaurant** | Propriétaire du restaurant | Gérer menu, commandes, zones, bannir clients, dashboard |
| **admin** | Administrateur système | Toutes les permissions (support technique) |

---

## ⚙️ Configuration initiale

### 1. Variables d'environnement Frontend

Créez un fichier `.env` dans votre projet frontend :

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### 2. Configuration Axios

```typescript
// src/api/axios.ts
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercepteur pour ajouter le token JWT
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Intercepteur pour gérer les erreurs
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expiré ou invalide
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
```

### 3. Configuration Socket.io

```typescript
// src/socket/socket.ts
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL;

export const initSocket = (token: string) => {
  return io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });
};
```

---

## 🔐 Authentification

### Format du numéro de téléphone

⚠️ **IMPORTANT** : Le système est optimisé pour le Togo

- **Téléphone obligatoire** à l'inscription
- **Email optionnel** (peut être omis)
- Le backend normalise automatiquement les formats suivants :

| Format envoyé | Accepté |
|---------------|---------|
| `90123456` | ✅ |
| `90 12 34 56` | ✅ |
| `22890123456` | ✅ |
| `+22890123456` | ✅ |
| `0022890123456` | ✅ |

**Recommandation UI** : Afficher automatiquement `+228` dans l'input téléphone

```tsx
// Exemple React
<input
  type="tel"
  placeholder="90 12 34 56"
  prefix="+228"
  maxLength={8}
/>
```

### 1. Inscription (Register)

**Endpoint** : `POST /auth/register`

```typescript
interface RegisterData {
  name: string;           // Obligatoire
  phone: string;          // Obligatoire (format togolais)
  password: string;       // Obligatoire (min 6 caractères)
  email?: string;         // OPTIONNEL
  role?: 'client' | 'restaurant';  // Défaut: 'client'
}

// Exemple d'appel
const register = async (data: RegisterData) => {
  const response = await api.post('/auth/register', data);
  return response.data;
};

// Exemple d'utilisation
const handleRegister = async () => {
  try {
    const result = await register({
      name: 'Jean Dupont',
      phone: '90123456',      // Sera normalisé en +22890123456
      password: 'Password123!',
      email: 'jean@example.com'  // Peut être omis
    });
    
    // Sauvegarder le token
    localStorage.setItem('token', result.data.token);
    localStorage.setItem('user', JSON.stringify(result.data.user));
    
    // Rediriger selon le rôle
    if (result.data.user.role === 'restaurant') {
      navigate('/dashboard');
    } else {
      navigate('/menu');
    }
  } catch (error) {
    console.error(error.response?.data?.message);
  }
};
```

**Réponse succès (201)** :
```json
{
  "success": true,
  "message": "Inscription réussie",
  "data": {
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "name": "Jean Dupont",
      "email": "jean@example.com",
      "phone": "+22890123456",
      "role": "client",
      "loyaltyPoints": 0
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### 2. Connexion (Login)

**Endpoint** : `POST /auth/login`

```typescript
interface LoginData {
  phone?: string;         // Téléphone (recommandé)
  email?: string;         // Ou email (si fourni à l'inscription)
  identifier?: string;    // Ou identifier (téléphone ou email)
  password: string;       // Obligatoire
}

// Exemple avec téléphone (recommandé)
const login = async (phone: string, password: string) => {
  const response = await api.post('/auth/login', {
    phone,
    password
  });
  return response.data;
};

// Exemple avec email
const loginWithEmail = async (email: string, password: string) => {
  const response = await api.post('/auth/login', {
    email,
    password
  });
  return response.data;
};
```

**Réponse succès (200)** :
```json
{
  "success": true,
  "message": "Connexion réussie",
  "data": {
    "user": {
      "id": "507f1f77bcf86cd799439011",
      "name": "Jean Dupont",
      "email": "jean@example.com",
      "phone": "+22890123456",
      "role": "client",
      "loyaltyPoints": 150,
      "addresses": [...]
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### 3. Récupérer le profil

**Endpoint** : `GET /auth/profile`  
**Auth** : ✅ Requise

```typescript
const getProfile = async () => {
  const response = await api.get('/auth/profile');
  return response.data;
};
```

---

## 📡 Endpoints API

### 🍽️ Menu

#### Lister tous les plats

**Endpoint** : `GET /menu`  
**Auth** : ❌ Publique

```typescript
interface GetMenuParams {
  category?: string;      // Filtrer par catégorie
  available?: boolean;    // Filtrer disponibles uniquement
  restaurant?: string;    // Filtrer par restaurant ID
}

const getMenu = async (params?: GetMenuParams) => {
  const response = await api.get('/menu', { params });
  return response.data;
};
```

**Réponse** :
```json
{
  "success": true,
  "results": 5,
  "data": {
    "menuItems": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "name": "Riz sauce arachide",
        "description": "Plat traditionnel togolais",
        "price": 1500,
        "category": "Plats",
        "image": "https://res.cloudinary.com/.../image.jpg",
        "isAvailable": true,
        "isFeatured": true,
        "restaurant": {...}
      }
    ]
  }
}
```

#### Récupérer un plat

**Endpoint** : `GET /menu/:id`  
**Auth** : ❌ Publique

```typescript
const getMenuItem = async (id: string) => {
  const response = await api.get(`/menu/${id}`);
  return response.data;
};
```

#### Créer un plat (Restaurant/Admin)

**Endpoint** : `POST /menu`  
**Auth** : ✅ Restaurant/Admin

```typescript
interface CreateMenuItemData {
  name: string;
  description: string;
  price: number;
  category: string;
  preparationTime?: number;
  image?: File;  // Fichier image (multipart/form-data)
  isFeatured?: boolean;
}

const createMenuItem = async (data: CreateMenuItemData) => {
  const formData = new FormData();
  formData.append('name', data.name);
  formData.append('description', data.description);
  formData.append('price', data.price.toString());
  formData.append('category', data.category);
  
  if (data.image) {
    formData.append('image', data.image);
  }
  
  const response = await api.post('/menu', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data;
};
```

#### Modifier un plat (Restaurant/Admin)

**Endpoint** : `PUT /menu/:id`  
**Auth** : ✅ Restaurant/Admin

```typescript
const updateMenuItem = async (id: string, data: Partial<CreateMenuItemData>) => {
  const formData = new FormData();
  
  Object.keys(data).forEach(key => {
    if (data[key] !== undefined) {
      formData.append(key, data[key]);
    }
  });
  
  const response = await api.put(`/menu/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data;
};
```

#### Supprimer un plat (Restaurant/Admin)

**Endpoint** : `DELETE /menu/:id`  
**Auth** : ✅ Restaurant/Admin

```typescript
const deleteMenuItem = async (id: string) => {
  const response = await api.delete(`/menu/${id}`);
  return response.data;
};
```

#### Toggle disponibilité (Restaurant/Admin)

**Endpoint** : `PATCH /menu/:id/availability`  
**Auth** : ✅ Restaurant/Admin

```typescript
const toggleAvailability = async (id: string) => {
  const response = await api.patch(`/menu/${id}/availability`);
  return response.data;
};
```

---

### 📦 Commandes

#### Créer une commande (Client)

**Endpoint** : `POST /orders`  
**Auth** : ✅ Client

```typescript
interface CreateOrderData {
  items: {
    menuItem: string;  // ID du plat
    quantity: number;
  }[];
  deliveryAddress: {
    gpsCoordinates: {
      latitude: number;
      longitude: number;
    };
    landmark: string;
    zone: string;
  };
  paymentMethod: 'cash' | 'mobile_money';
  notes?: string;
}

const createOrder = async (data: CreateOrderData) => {
  const response = await api.post('/orders', data);
  return response.data;
};

// Exemple d'utilisation
const handleOrder = async () => {
  try {
    const order = await createOrder({
      items: [
        { menuItem: '507f1f77bcf86cd799439011', quantity: 2 },
        { menuItem: '507f1f77bcf86cd799439012', quantity: 1 }
      ],
      deliveryAddress: {
        gpsCoordinates: {
          latitude: 6.1319,
          longitude: 1.2228
        },
        landmark: 'Face à la pharmacie',
        zone: 'Hédzranawoé'
      },
      paymentMethod: 'cash',
      notes: 'Sans piment s\'il vous plaît'
    });
    
    console.log('Commande créée:', order);
  } catch (error) {
    console.error(error.response?.data?.message);
  }
};
```

**Réponse (201)** :
```json
{
  "success": true,
  "message": "Commande créée avec succès",
  "data": {
    "order": {
      "_id": "507f1f77bcf86cd799439013",
      "orderNumber": "ORD-20260129-001",
      "status": "pending",
      "items": [...],
      "subtotal": 3000,
      "deliveryFee": 500,
      "totalAmount": 3500,
      "customer": {...},
      "deliveryAddress": {...},
      "createdAt": "2026-01-29T10:30:00.000Z"
    }
  }
}
```

#### Mes commandes (Client)

**Endpoint** : `GET /orders/my-orders`  
**Auth** : ✅ Client

```typescript
const getMyOrders = async () => {
  const response = await api.get('/orders/my-orders');
  return response.data;
};
```

#### Détails d'une commande

**Endpoint** : `GET /orders/:id`  
**Auth** : ✅ Requise

```typescript
const getOrderById = async (id: string) => {
  const response = await api.get(`/orders/${id}`);
  return response.data;
};
```

#### Recommander (Client)

**Endpoint** : `POST /orders/:id/reorder`  
**Auth** : ✅ Client

```typescript
const reorder = async (orderId: string) => {
  const response = await api.post(`/orders/${orderId}/reorder`);
  return response.data;
};
```

#### Annuler une commande (Client)

**Endpoint** : `PATCH /orders/:id/cancel`  
**Auth** : ✅ Client

```typescript
const cancelOrder = async (orderId: string) => {
  const response = await api.patch(`/orders/${orderId}/cancel`);
  return response.data;
};
```

#### Toutes les commandes (Restaurant/Admin)

**Endpoint** : `GET /orders`  
**Auth** : ✅ Restaurant/Admin

```typescript
interface GetAllOrdersParams {
  status?: 'pending' | 'confirmed' | 'preparing' | 'delivering' | 'delivered' | 'cancelled';
}

const getAllOrders = async (params?: GetAllOrdersParams) => {
  const response = await api.get('/orders', { params });
  return response.data;
};
```

#### Changer le statut (Restaurant/Admin)

**Endpoint** : `PATCH /orders/:id/status`  
**Auth** : ✅ Restaurant/Admin

```typescript
type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'delivering' | 'delivered' | 'cancelled';

const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
  const response = await api.patch(`/orders/${orderId}/status`, { status });
  return response.data;
};
```

#### Stats du jour (Restaurant/Admin)

**Endpoint** : `GET /orders/stats/today`  
**Auth** : ✅ Restaurant/Admin

```typescript
const getTodayStats = async () => {
  const response = await api.get('/orders/stats/today');
  return response.data;
};
```

---

### 👤 Utilisateurs

#### Mon profil

**Endpoint** : `GET /users/profile`  
**Auth** : ✅ Requise

```typescript
const getUserProfile = async () => {
  const response = await api.get('/users/profile');
  return response.data;
};
```

#### Points de fidélité

**Endpoint** : `GET /users/loyalty-points`  
**Auth** : ✅ Client

```typescript
const getLoyaltyPoints = async () => {
  const response = await api.get('/users/loyalty-points');
  return response.data;
};
```

#### Ajouter une adresse

**Endpoint** : `POST /users/addresses`  
**Auth** : ✅ Requise

```typescript
interface AddAddressData {
  label?: string;
  gpsCoordinates: {
    latitude: number;
    longitude: number;
  };
  landmark: string;
  zone: string;
}

const addAddress = async (data: AddAddressData) => {
  const response = await api.post('/users/addresses', data);
  return response.data;
};
```

#### Modifier une adresse

**Endpoint** : `PUT /users/addresses/:id`  
**Auth** : ✅ Requise

```typescript
const updateAddress = async (addressId: string, data: Partial<AddAddressData>) => {
  const response = await api.put(`/users/addresses/${addressId}`, data);
  return response.data;
};
```

#### Supprimer une adresse

**Endpoint** : `DELETE /users/addresses/:id`  
**Auth** : ✅ Requise

```typescript
const deleteAddress = async (addressId: string) => {
  const response = await api.delete(`/users/addresses/${addressId}`);
  return response.data;
};
```

---

### 🛡️ Administration

#### Statistiques dashboard

**Endpoint** : `GET /admin/dashboard/stats`  
**Auth** : ✅ Restaurant/Admin

```typescript
const getDashboardStats = async () => {
  const response = await api.get('/admin/dashboard/stats');
  return response.data;
};
```

**Réponse** :
```json
{
  "success": true,
  "data": {
    "totalUsers": 150,
    "totalOrders": 320,
    "totalMenuItems": 25,
    "pendingOrders": 5,
    "todayRevenue": 45000,
    "todayOrdersCount": 12,
    "monthRevenue": 850000,
    "monthOrdersCount": 215,
    "topItems": [...]
  }
}
```

#### Liste des utilisateurs

**Endpoint** : `GET /admin/users`  
**Auth** : ✅ Restaurant/Admin

```typescript
const getAllUsers = async () => {
  const response = await api.get('/admin/users');
  return response.data;
};
```

#### Bannir un utilisateur

**Endpoint** : `PATCH /admin/users/:id/ban`  
**Auth** : ✅ Restaurant/Admin

```typescript
const banUser = async (userId: string) => {
  const response = await api.patch(`/admin/users/${userId}/ban`);
  return response.data;
};
```

#### Débannir un utilisateur

**Endpoint** : `PATCH /admin/users/:id/unban`  
**Auth** : ✅ Restaurant/Admin

```typescript
const unbanUser = async (userId: string) => {
  const response = await api.patch(`/admin/users/${userId}/unban`);
  return response.data;
};
```

#### Générer PDF de commande

**Endpoint** : `GET /admin/orders/:id/pdf`  
**Auth** : ✅ Restaurant/Admin

```typescript
const generateOrderPDF = async (orderId: string) => {
  const response = await api.get(`/admin/orders/${orderId}/pdf`, {
    responseType: 'blob'  // Important pour les fichiers
  });
  
  // Télécharger le PDF
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `commande-${orderId}.pdf`);
  document.body.appendChild(link);
  link.click();
  link.remove();
};
```

---

### 🗺️ Zones de livraison

#### Lister les zones

**Endpoint** : `GET /zones`  
**Auth** : ❌ Publique

```typescript
const getZones = async () => {
  const response = await api.get('/zones');
  return response.data;
};
```

**Réponse** :
```json
{
  "success": true,
  "count": 6,
  "data": {
    "zones": [
      {
        "_id": "507f1f77bcf86cd799439014",
        "name": "Hédzranawoé",
        "deliveryFee": 500,
        "isActive": true
      },
      {
        "_id": "507f1f77bcf86cd799439015",
        "name": "Adidogomé",
        "deliveryFee": 1000,
        "isActive": true
      }
    ]
  }
}
```

#### Calculer frais de livraison

**Endpoint** : `POST /zones/calculate-fee`  
**Auth** : ❌ Publique

```typescript
const calculateDeliveryFee = async (zoneName: string) => {
  const response = await api.post('/zones/calculate-fee', {
    zone: zoneName  // Ou "zoneName"
  });
  return response.data;
};

// Exemple
const fee = await calculateDeliveryFee('Hédzranawoé');
// Retourne: { success: true, data: { zone: 'Hédzranawoé', deliveryFee: 500 } }
```

#### Créer une zone (Restaurant/Admin)

**Endpoint** : `POST /zones`  
**Auth** : ✅ Restaurant/Admin

```typescript
interface CreateZoneData {
  name: string;
  deliveryFee: number;
  isActive?: boolean;
}

const createZone = async (data: CreateZoneData) => {
  const response = await api.post('/zones', data);
  return response.data;
};
```

#### Modifier une zone (Restaurant/Admin)

**Endpoint** : `PUT /zones/:id`  
**Auth** : ✅ Restaurant/Admin

```typescript
const updateZone = async (id: string, data: Partial<CreateZoneData>) => {
  const response = await api.put(`/zones/${id}`, data);
  return response.data;
};
```

#### Supprimer une zone (Restaurant/Admin)

**Endpoint** : `DELETE /zones/:id`  
**Auth** : ✅ Restaurant/Admin

```typescript
const deleteZone = async (id: string) => {
  const response = await api.delete(`/zones/${id}`);
  return response.data;
};
```

---

## 📊 Schémas de données

### User (Utilisateur)

```typescript
interface User {
  _id: string;
  name: string;
  email?: string;          // Optionnel
  phone: string;           // Format: +22890123456
  role: 'client' | 'restaurant' | 'admin';
  loyaltyPoints: number;
  isActive: boolean;
  isBanned: boolean;
  addresses: Address[];
  createdAt: string;
  updatedAt: string;
}

interface Address {
  _id: string;
  label?: string;
  gpsCoordinates: {
    latitude: number;
    longitude: number;
  };
  landmark: string;
  zone: string;
}
```

### MenuItem (Plat du menu)

```typescript
interface MenuItem {
  _id: string;
  name: string;
  description: string;
  price: number;           // En FCFA
  category: string;
  image?: string;          // URL Cloudinary
  preparationTime?: number; // En minutes
  isAvailable: boolean;
  isFeatured: boolean;
  restaurant: string;      // ID du restaurant
  createdAt: string;
  updatedAt: string;
}
```

### Order (Commande)

```typescript
interface Order {
  _id: string;
  orderNumber: string;     // Format: ORD-YYYYMMDD-XXX
  customer: User;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  status: OrderStatus;
  paymentMethod: 'cash' | 'mobile_money';
  paymentStatus: 'pending' | 'paid' | 'failed';
  deliveryAddress: Address;
  notes?: string;
  loyaltyPointsEarned: number;
  createdAt: string;
  updatedAt: string;
}

interface OrderItem {
  menuItem: string;        // ID du plat
  name: string;
  price: number;
  quantity: number;
  subtotal: number;
}

type OrderStatus = 
  | 'pending'    // En attente
  | 'confirmed'  // Confirmée
  | 'preparing'  // En préparation
  | 'delivering' // En livraison
  | 'delivered'  // Livrée
  | 'cancelled'; // Annulée
```

### Zone (Zone de livraison)

```typescript
interface Zone {
  _id: string;
  name: string;
  deliveryFee: number;     // En FCFA
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
```

---

## 🔌 WebSocket (temps réel)

### Initialisation

```typescript
import { initSocket } from './socket';

// Après connexion réussie
const token = localStorage.getItem('token');
const socket = initSocket(token);

socket.on('connect', () => {
  console.log('✅ Connecté au serveur Socket.io');
});

socket.on('disconnect', () => {
  console.log('❌ Déconnecté du serveur');
});
```

### Événements à écouter

#### 1. Nouvelle commande (Restaurant)

```typescript
socket.on('new-order', (data) => {
  console.log('📦 Nouvelle commande:', data);
  // {
  //   orderId: '507f1f77bcf86cd799439013',
  //   clientName: 'Jean Dupont',
  //   items: [...],
  //   total: 3500
  // }
  
  // Afficher une notification
  showNotification('Nouvelle commande reçue !');
  
  // Rafraîchir la liste des commandes
  fetchOrders();
});
```

#### 2. Mise à jour de statut (Client)

```typescript
socket.on('order-status-update', (data) => {
  console.log('🔄 Statut mis à jour:', data);
  // {
  //   orderId: '507f1f77bcf86cd799439013',
  //   status: 'preparing'
  // }
  
  // Mettre à jour l'UI
  updateOrderStatus(data.orderId, data.status);
  
  // Messages selon le statut
  const messages = {
    confirmed: 'Votre commande a été confirmée',
    preparing: 'Votre commande est en préparation',
    delivering: 'Votre commande est en cours de livraison',
    delivered: 'Votre commande a été livrée'
  };
  
  showNotification(messages[data.status]);
});
```

#### 3. Notification admin

```typescript
socket.on('admin-notification', (data) => {
  console.log('🔔 Notification admin:', data);
  // {
  //   type: 'order' | 'user' | 'system',
  //   message: 'Message de notification',
  //   data: {...}
  // }
});
```

### Envoyer des événements

```typescript
// Ping pour maintenir la connexion
socket.emit('ping');

// Déconnexion propre
socket.disconnect();
```

---

## ⚠️ Gestion des erreurs

### Format des erreurs

Toutes les erreurs suivent ce format :

```json
{
  "success": false,
  "message": "Message d'erreur lisible"
}
```

### Codes HTTP

| Code | Signification | Action recommandée |
|------|---------------|-------------------|
| 200 | Succès | Traiter la réponse |
| 201 | Créé avec succès | Rediriger/Afficher succès |
| 400 | Données invalides | Afficher erreur de validation |
| 401 | Non authentifié | Rediriger vers login |
| 403 | Accès refusé | Afficher message d'erreur |
| 404 | Non trouvé | Afficher page 404 |
| 500 | Erreur serveur | Afficher erreur générique |

### Exemple de gestion

```typescript
const handleApiError = (error: any) => {
  if (error.response) {
    // Erreur retournée par le serveur
    const status = error.response.status;
    const message = error.response.data?.message || 'Une erreur est survenue';
    
    switch (status) {
      case 400:
        showToast(message, 'error');
        break;
      case 401:
        localStorage.removeItem('token');
        navigate('/login');
        showToast('Session expirée, veuillez vous reconnecter', 'warning');
        break;
      case 403:
        showToast('Vous n\'avez pas les permissions nécessaires', 'error');
        break;
      case 404:
        showToast('Ressource non trouvée', 'error');
        break;
      default:
        showToast(message, 'error');
    }
  } else if (error.request) {
    // Pas de réponse du serveur
    showToast('Impossible de contacter le serveur', 'error');
  } else {
    // Autre erreur
    showToast('Une erreur inattendue s\'est produite', 'error');
  }
};
```

---

## ✨ Bonnes pratiques

### 1. Gestion de l'état

**Recommandation** : Utiliser un state manager (Redux, Zustand, Context API)

```typescript
// Exemple avec Zustand
import create from 'zustand';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: localStorage.getItem('token'),
  isAuthenticated: !!localStorage.getItem('token'),
  
  login: (token, user) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    set({ token, user, isAuthenticated: true });
  },
  
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({ token: null, user: null, isAuthenticated: false });
  }
}));
```

### 2. Protection des routes

```typescript
// ProtectedRoute.tsx
import { Navigate } from 'react-router-dom';
import { useAuthStore } from './store/auth';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ('client' | 'restaurant' | 'admin')[];
}

export const ProtectedRoute = ({ children, allowedRoles }: ProtectedRouteProps) => {
  const { isAuthenticated, user } = useAuthStore();
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  
  return <>{children}</>;
};

// Utilisation
<Route
  path="/dashboard"
  element={
    <ProtectedRoute allowedRoles={['restaurant', 'admin']}>
      <Dashboard />
    </ProtectedRoute>
  }
/>
```

### 3. Formatage des prix

```typescript
// utils/format.ts
export const formatPrice = (price: number): string => {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'XOF',
    minimumFractionDigits: 0,
  }).format(price);
};

// Utilisation
formatPrice(1500); // "1 500 FCFA"
```

### 4. Formatage des numéros de téléphone

```typescript
export const formatPhone = (phone: string): string => {
  // +22890123456 → +228 90 12 34 56
  if (phone.startsWith('+228')) {
    const number = phone.substring(4);
    return `+228 ${number.substring(0, 2)} ${number.substring(2, 4)} ${number.substring(4, 6)} ${number.substring(6)}`;
  }
  return phone;
};
```

### 5. Composant d'upload d'image

```typescript
// ImageUpload.tsx
interface ImageUploadProps {
  onImageSelect: (file: File) => void;
  preview?: string;
}

export const ImageUpload = ({ onImageSelect, preview }: ImageUploadProps) => {
  const [previewUrl, setPreviewUrl] = useState(preview);
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImageSelect(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };
  
  return (
    <div>
      <input
        type="file"
        accept="image/*"
        onChange={handleChange}
      />
      {previewUrl && (
        <img src={previewUrl} alt="Preview" style={{ maxWidth: 200 }} />
      )}
    </div>
  );
};
```

### 6. Hook personnalisé pour les commandes en temps réel

```typescript
// hooks/useRealtimeOrders.ts
import { useEffect } from 'react';
import { useAuthStore } from '../store/auth';
import { initSocket } from '../socket';

export const useRealtimeOrders = (onNewOrder: (order: any) => void) => {
  const { token } = useAuthStore();
  
  useEffect(() => {
    if (!token) return;
    
    const socket = initSocket(token);
    
    socket.on('new-order', onNewOrder);
    
    return () => {
      socket.off('new-order', onNewOrder);
      socket.disconnect();
    };
  }, [token, onNewOrder]);
};

// Utilisation
const Dashboard = () => {
  const [orders, setOrders] = useState([]);
  
  useRealtimeOrders((newOrder) => {
    setOrders(prev => [newOrder, ...prev]);
    showNotification('Nouvelle commande !');
  });
  
  return <OrdersList orders={orders} />;
};
```

---

## 🎯 Flux utilisateur recommandés

### Client

1. **Inscription/Connexion** → Sauvegarder token
2. **Parcourir menu** → Ajouter au panier (state local)
3. **Sélectionner adresse** → Calculer frais de livraison
4. **Passer commande** → Confirmation
5. **Suivre commande** → WebSocket pour mises à jour temps réel

### Restaurant

1. **Connexion** → Dashboard
2. **Gérer menu** → CRUD des plats
3. **Recevoir commandes** → WebSocket pour notifications
4. **Traiter commandes** → Changer statuts
5. **Voir statistiques** → Dashboard

---

## 📝 Checklist Frontend

### Phase 1 : Configuration
- [ ] Configurer Axios avec intercepteurs
- [ ] Configurer Socket.io
- [ ] Créer store pour authentification
- [ ] Créer composant ProtectedRoute

### Phase 2 : Authentification
- [ ] Page inscription (avec input téléphone optimisé)
- [ ] Page connexion
- [ ] Gestion du token JWT
- [ ] Redirection selon rôle

### Phase 3 : Client
- [ ] Liste du menu avec filtres
- [ ] Détails d'un plat
- [ ] Panier (state local)
- [ ] Formulaire de commande
- [ ] Liste de mes commandes
- [ ] Suivi de commande en temps réel
- [ ] Gestion des adresses
- [ ] Affichage points de fidélité

### Phase 4 : Restaurant/Admin
- [ ] Dashboard avec statistiques
- [ ] Gestion du menu (CRUD)
- [ ] Upload d'images
- [ ] Liste des commandes avec filtres
- [ ] Changement de statut commande
- [ ] Notifications temps réel
- [ ] Gestion des zones
- [ ] Liste des utilisateurs
- [ ] Bannir/Débannir

---

## 🔗 Ressources

- **API Documentation** : http://localhost:5000/api-docs
- **Backend Guide** : [BACKEND_GUIDE.md](.me/BACKEND_GUIDE.md)
- **README** : [README.md](README.md)

---

**📧 Questions ?** Référez-vous à la documentation Swagger ou contactez l'équipe backend.

**Dernière mise à jour** : 29 janvier 2026
