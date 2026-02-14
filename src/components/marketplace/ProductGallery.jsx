import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../../services/firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import { useCart } from '../context/CartContext';
import { ShoppingBag, Search, Package, Check, ShoppingCart, Plus, Minus, UserCircle } from 'lucide-react';
import './ProductGallery.css';

const ProductGallery = () => {
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Tous");
  const [localQtys, setLocalQtys] = useState({});

  const { addToCart, cartItems, updateQuantity } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'produits'), (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  const getItemInCart = (id) => cartItems.find(item => item.id === id);

  const categories = ["Tous", ...new Set(products.map(p => p.categorie).filter(Boolean))];

  const handleQtyAdjust = (productId, delta) => {
    const itemInCart = getItemInCart(productId);
    const currentQty = itemInCart ? itemInCart.quantity : (localQtys[productId] || 1);
    const newQty = Math.max(1, currentQty + delta);

    if (itemInCart) {
      updateQuantity(productId, newQty);
    } else {
      setLocalQtys(prev => ({ ...prev, [productId]: newQty }));
    }
  };

  const filteredProducts = products.filter(p => {
    const name = (p.sku || "").toLowerCase();
    const matchSearch = name.includes(searchTerm.toLowerCase());
    const matchCat = selectedCategory === "Tous" || p.categorie === selectedCategory;
    return matchSearch && matchCat;
  });

  return (
    <div className="gallery-page">
      <header className="gallery-header">
        <div className="header-top">
          <div className="logo-section">
            <h1>Marché <span>Déco</span></h1>
          </div>
          <div className="header-actions">
            <button className="admin-btn" onClick={() => navigate('/login')} title="Admin">
              <UserCircle size={22} />
            </button>
            <button className="cart-nav-btn" onClick={() => navigate('/panier')}>
              <ShoppingBag size={24} />
              {cartItems.length > 0 && (
                <span className="cart-badge-float">{cartItems.length}</span>
              )}
            </button>
          </div>
        </div>

        <div className="search-and-filters">
          <div className="search-bar">
            <Search size={20} className="search-icon" />
            <input 
              type="text" 
              placeholder="Rechercher un article..." 
              onChange={(e) => setSearchTerm(e.target.value)} 
            />
          </div>
          
          <div className="categories-scroll">
            {categories.map(cat => (
              <button 
                key={cat}
                className={`category-pill ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="products-grid">
        {filteredProducts.map(product => {
          const itemInCart = getItemInCart(product.id);
          const displayQty = itemInCart ? itemInCart.quantity : (localQtys[product.id] || 1);

          return (
            <div key={product.id} className={`product-card ${itemInCart ? 'in-cart' : ''}`}>
              <div className="image-wrapper">
                <img src={product.imageUrl} alt={product.sku} loading="lazy" />
                {product.categorie && <span className="cat-tag">{product.categorie}</span>}
              </div>
              
              <div className="product-info">
                <h3>{product.sku}</h3>
                <div className="price-row">
                  <span className="currency">FCFA</span>
                  <span className="amount">{Number(product.prixParticulier || 0).toLocaleString()}</span>
                </div>

                <div className="card-controls">
                  <div className="qty-selector">
                    <button onClick={() => handleQtyAdjust(product.id, -1)} disabled={displayQty <= 1}>
                      <Minus size={16} />
                    </button>
                    <span className="qty-val">{displayQty}</span>
                    <button onClick={() => handleQtyAdjust(product.id, 1)}>
                      <Plus size={16} />
                    </button>
                  </div>
                  
                  <button 
                    className={`buy-btn ${itemInCart ? 'added' : ''}`}
                    onClick={() => !itemInCart && addToCart(product, displayQty)}
                  >
                    {itemInCart ? (
                      <><Check size={18} /><span>Dans le panier</span></>
                    ) : (
                      <><ShoppingCart size={18} /><span>Ajouter</span></>
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredProducts.length === 0 && (
        <div className="empty-state">
          <Package size={48} />
          <p>Aucun article ne correspond à votre recherche</p>
        </div>
      )}
    </div>
  );
};

export default ProductGallery;