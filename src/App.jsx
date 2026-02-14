import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './services/firebase';
import { CartProvider } from './components/context/CartContext';
import Navbar from './components/Navbar/Navbar';
import Login from './pages/Login/Login';
import Inventory from './pages/Inventory/Inventory';
import Clients from './pages/Clients/Clients';
import Orders from './pages/Orders/Orders';
import Reports from './pages/Reports/Reports';
import Dashboard from './pages/Dashboard/Dashboard';

import ProductGallery from './components/marketplace/ProductGallery';
import Cart from './components/marketplace/Cart';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Écoute en temps réel si l'admin est connecté ou non
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) return <div className="loading">Chargement...</div>;

  return (
    <Router>
      <CartProvider> {/* Enveloppe toute l'app pour gérer le panier partout */}
        <div className="app-container">
          {/* On affiche la Navbar seulement si l'admin est connecté */}
          {user && <Navbar />} 
          
          <main className="content-area">
            <Routes>
              {/* --- ROUTES PUBLIQUES (Accessibles à tous) --- */}
              {/* Si l'admin est connecté, "/" le redirige vers le dashboard au lieu de la boutique */}
<Route path="/" element={user ? <Navigate to="/dashboard" /> : <ProductGallery />} /> 

{/* Si l'admin est connecté, il n'a plus accès à la page login, il va au dashboard */}
<Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />
              <Route path="/panier" element={<Cart />} />

              {/* --- ROUTES PRIVÉES (Seulement pour toi l'Admin) --- */}
              <Route 
                path="/dashboard" 
                element={user ? <Dashboard /> : <Navigate to="/login" />} 
              />
              <Route 
                path="/inventaire" 
                element={user ? <Inventory /> : <Navigate to="/login" />} 
              />
              <Route 
                path="/commandes" 
                element={user ? <Orders /> : <Navigate to="/login" />} 
              />
              <Route 
                path="/rapports" 
                element={user ? <Reports /> : <Navigate to="/login" />} 
              />
              <Route 
                path="/clients" 
                element={user ? <Clients /> : <Navigate to="/login" />} 
              />

              {/* Redirection automatique vers la boutique si la page n'existe pas */}
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </main>
        </div>
      </CartProvider>
    </Router>
  );
}

export default App;