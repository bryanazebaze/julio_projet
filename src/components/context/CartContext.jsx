import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  // Persistance du panier : récupère les données du localStorage au démarrage
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem('cart_storage');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Erreur de lecture du localStorage", e);
      return [];
    }
  });

  // Sauvegarde automatique dès que le panier change
  useEffect(() => {
    localStorage.setItem('cart_storage', JSON.stringify(cartItems));
  }, [cartItems]);

  // Ajouter au panier
  const addToCart = (product, selectedQty = 1) => {
    setCartItems((prev) => {
      const exist = prev.find(item => item.id === product.id);
      const qtyToAdd = Number(selectedQty);

      if (exist) {
        return prev.map(item =>
          item.id === product.id 
            ? { ...item, quantity: Number(item.quantity) + qtyToAdd } 
            : item
        );
      }
      return [...prev, { ...product, quantity: qtyToAdd }];
    });
  };

  // MISE À JOUR DE LA QUANTITÉ (Version corrigée pour PC)
  const updateQuantity = useCallback((id, newQty) => {
    const cleanQty = Math.max(1, Number(newQty) || 1);
    
    setCartItems(prev => {
      // 1. On calcule le nouvel état
      const nextState = prev.map(item => 
        item.id === id ? { ...item, quantity: cleanQty } : item
      );
      
      // 2. On renvoie une NOUVELLE COPIE du tableau [...nextState]
      // C'est ce qui force React sur PC à redessiner les composants instantanément
      return [...nextState];
    });
  }, []);

  // Supprimer un article
  const removeFromCart = (id) => {
    setCartItems(prev => prev.filter(item => item.id !== id));
  };

  // Vider le panier
  const clearCart = () => setCartItems([]);

  return (
    <CartContext.Provider value={{ 
      cartItems, 
      addToCart, 
      removeFromCart, 
      clearCart, 
      updateQuantity 
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);