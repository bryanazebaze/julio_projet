import React, { useState, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { useNavigate } from 'react-router-dom';
import { db } from '../../services/firebase'; 
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Trash2, ArrowLeft, MessageCircle, ShoppingBag, User, Phone, Minus, Plus } from 'lucide-react';
import './Cart.css';

const Cart = () => {
  const { cartItems, removeFromCart, updateQuantity } = useCart();
  const navigate = useNavigate();
  const [clientInfo, setClientInfo] = useState({ nom: '', telephone: '' });
  
  // Force le rafraîchissement lors des changements de quantité
  const [refreshTick, setRefreshTick] = useState(0);
  const forceUpdate = () => setRefreshTick(prev => prev + 1);

  const calculateTotal = () => {
    return cartItems.reduce((acc, item) => {
      const price = Number(String(item.prixParticulier).replace(/\s/g, '')) || 0;
      return acc + (price * (Number(item.quantity) || 0));
    }, 0);
  };

  const handleQtyChange = (id, newQty) => {
    updateQuantity(id, newQty);
    forceUpdate();
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!clientInfo.nom || !clientInfo.telephone) return alert("Veuillez remplir vos informations");

    try {
      const orderTotal = calculateTotal();
      // Génération d'un ID de commande unique (ex: #7B2XW)
      const orderId = Math.random().toString(36).substring(2, 7).toUpperCase();

      const orderData = {
        client: clientInfo,
        items: cartItems.map(item => ({
          sku: item.sku,
          quantite: Number(item.quantity),
          prix: Number(String(item.prixParticulier).replace(/\s/g, '')),
        })),
        total: orderTotal,
        orderNumber: orderId,
        createdAt: serverTimestamp()
      };
      
      await addDoc(collection(db, "commandes"), orderData);
      
      // --- CONSTRUCTION DU MESSAGE WHATSAPP PRO ---
      const separator = "━━━━━━━━━━━━━━━━━━";
      let message = `👤 *CLIENT : ${clientInfo.nom.toUpperCase()}*\n`;
      message += `📞 TEL : ${clientInfo.telephone}\n`;
      message += `${separator}\n`;
      message += `📦 BON DE COMMANDE #${orderId}\n`;
      message += `${separator}\n\n`;

      cartItems.forEach(item => {
        const p = Number(String(item.prixParticulier).replace(/\s/g, '')) || 0;
        message += `🔹 ${item.sku} (x${item.quantity}) = ${(p * item.quantity).toLocaleString()} F\n`;
      });

      message += `\n💰 *TOTAL ESTIMÉ : ${orderTotal.toLocaleString()} FCFA*\n`;
      message += `${separator}\n`;
      message += `Bonjour, je suis ${clientInfo.nom}, je viens de valider mon panier sur le site.`;

      window.location.href = `https://wa.me/237652959183?text=${encodeURIComponent(message)}`;
    } catch (e) { 
      console.error("Erreur commande:", e);
      alert("Erreur lors de la validation.");
    }
  };

  if (cartItems.length === 0) return (
    <div className="empty-cart-container">
      <div className="empty-icon-circle"><ShoppingBag size={48} /></div>
      <h2>Votre panier est vide</h2>
      <button className="return-shop-btn" onClick={() => navigate('/')}>Boutique</button>
    </div>
  );

  return (
    <div className="cart-page">
      <span style={{display: 'none'}}>{refreshTick}</span>

      <header className="cart-header">
        <button className="back-btn" onClick={() => navigate('/')}>
          <ArrowLeft size={20} />
          <span>Continuer mes achats</span>
        </button>
        <h1>Mon Panier ({cartItems.length})</h1>
      </header>

      <div className="cart-grid">
        <section className="items-section">
          {cartItems.map((item) => {
            const price = Number(String(item.prixParticulier).replace(/\s/g, '')) || 0;
            return (
              <div key={item.id} className="cart-item-card">
                <div className="item-img-container">
                  <img src={item.imageUrl} alt={item.sku} />
                </div>
                
                <div className="item-details">
                  <div className="item-info">
                    <h3>{item.sku}</h3>
                    <p className="item-category">{item.categorie || 'Décoration'}</p>
                  </div>
                  
                  <div className="item-actions">
                    <div className="quantity-controls">
                      <button 
                        type="button"
                        onClick={() => handleQtyChange(item.id, item.quantity - 1)} 
                        disabled={item.quantity <= 1}
                      >
                        <Minus size={14} />
                      </button>
                      <span>{item.quantity}</span>
                      <button 
                        type="button"
                        onClick={() => handleQtyChange(item.id, item.quantity + 1)}
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <div className="item-price-block">
                      <span className="unit-price">{price.toLocaleString()} F / u</span>
                      <span className="total-price">{(price * item.quantity).toLocaleString()} F</span>
                    </div>
                  </div>
                </div>

                <button className="remove-item-btn" onClick={() => { removeFromCart(item.id); forceUpdate(); }}>
                  <Trash2 size={18} />
                </button>
              </div>
            );
          })}
        </section>

        <aside className="summary-sidebar">
          <div className="checkout-card">
            <h2>Résumé de la commande</h2>
            
            <form onSubmit={handleCheckout} className="checkout-form">
              <div className="form-group">
                <label>Nom complet</label>
                <div className="input-with-icon">
                  <User size={18} />
                  <input 
                    type="text" 
                    placeholder="Votre Nom" 
                    required 
                    onChange={e => setClientInfo({...clientInfo, nom: e.target.value})} 
                  />
                </div>
              </div>

              <div className="form-group">
                <label>WhatsApp</label>
                <div className="input-with-icon">
                  <Phone size={18} />
                  <input 
                    type="tel" 
                    placeholder="6xx xxx xxx" 
                    required 
                    onChange={e => setClientInfo({...clientInfo, telephone: e.target.value})} 
                  />
                </div>
              </div>

              <div className="price-summary">
                <div className="summary-line">
                  <span>Sous-total</span>
                  <span>{calculateTotal().toLocaleString()} F</span>
                </div>
                <div className="summary-total">
                  <span>Total</span>
                  <strong>{calculateTotal().toLocaleString()} FCFA</strong>
                </div>
              </div>

              <button type="submit" className="confirm-btn">
                <MessageCircle size={20} />
                Passer la commande
              </button>
            </form>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default Cart;