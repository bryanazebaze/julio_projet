import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, onSnapshot, addDoc, doc, updateDoc } from 'firebase/firestore';
import { Plus, X, Edit3, Image as ImageIcon } from 'lucide-react';
import './Inventory.css';

const Inventory = () => {
  const [products, setProducts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  
  const [formData, setFormData] = useState({
    sku: '', imageUrl: '', 
    stock: 0, seuil: 5, prixParticulier: 0, prixRevendeur: 0
  });

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'produits'), (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, imageUrl: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  const openAddModal = () => {
    setIsEditing(false);
    setFormData({ sku: '', imageUrl: '', stock: 0, seuil: 5, prixParticulier: 0, prixRevendeur: 0 });
    setShowModal(true);
  };

  const openEditModal = (product) => {
    setIsEditing(true);
    setCurrentId(product.id);
    setFormData({ ...product });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const dataToSave = {
      ...formData,
      stock: Number(formData.stock),
      seuil: Number(formData.seuil),
      prixParticulier: Number(formData.prixParticulier),
      prixRevendeur: Number(formData.prixRevendeur)
    };

    try {
      if (isEditing) {
        await updateDoc(doc(db, 'produits', currentId), dataToSave);
      } else {
        await addDoc(collection(db, 'produits'), dataToSave);
      }
      setShowModal(false);
    } catch (error) {
      console.error("Erreur:", error);
    }
  };

  return (
    <div className="inventory-page">
      <div className="inventory-header">
        <h2 className="page-title">Inventaire</h2>
        <button className="btn-primary" onClick={openAddModal}>
          <Plus size={18} /> Nouveau Produit
        </button>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{isEditing ? "Modifier" : "Nouveau Produit"}</h3>
              <button type="button" onClick={() => setShowModal(false)} className="close-modal-btn">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="image-upload-section">
                <div className="image-preview-circle">
                  {formData.imageUrl ? (
                    <img src={formData.imageUrl} alt="Preview" />
                  ) : (
                    <ImageIcon size={30} className="text-slate-300" />
                  )}
                  <input type="file" accept="image/*" onChange={handleImageChange} className="file-input-hidden" />
                </div>
                <span className="text-sm font-medium text-slate-500">Ajouter une photo</span>
              </div>

              <div className="form-elegant">
                <div className="input-field full-width">
                  <label>Référence / SKU</label>
                  <input type="text" value={formData.sku} required onChange={e => setFormData({...formData, sku: e.target.value})} />
                </div>

                <div className="form-grid-2">
                    <div className="input-field">
                      <label>Stock Actuel</label>
                      <input type="number" value={formData.stock} required onChange={e => setFormData({...formData, stock: e.target.value})} />
                    </div>
                    <div className="input-field">
                      <label>Seuil d'alerte</label>
                      <input type="number" value={formData.seuil} required onChange={e => setFormData({...formData, seuil: e.target.value})} />
                    </div>
                </div>

                <div className="form-grid-2">
                    <div className="input-field">
                      <label>Prix Part.</label>
                      <input type="number" value={formData.prixParticulier} required onChange={e => setFormData({...formData, prixParticulier: e.target.value})} />
                    </div>
                    <div className="input-field">
                      <label>Prix Rev.</label>
                      <input type="number" value={formData.prixRevendeur} required onChange={e => setFormData({...formData, prixRevendeur: e.target.value})} />
                    </div>
                </div>

                <button type="submit" className="btn-save">
                   {isEditing ? "Mettre à jour" : "Enregistrer le produit"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="inventory-container">
        <table className="inventory-table">
          <thead>
            <tr>
              <th>Aperçu</th>
              <th>SKU</th>
              <th>Stock</th>
              <th>Part.</th>
              <th>Rev.</th>
              <th>Act.</th>
            </tr>
          </thead>
          <tbody>
            {products.map(p => (
              <tr key={p.id}>
                <td>
                  <div className="product-image-badge">
                    {p.imageUrl ? <img src={p.imageUrl} alt={p.sku} /> : <ImageIcon size={14}/>}
                  </div>
                </td>
                <td className="sku-cell"><strong>{p.sku}</strong></td>
                <td>
                    <span className={`stock-tag ${p.stock <= p.seuil ? 'low' : ''}`}>
                        {p.stock}
                    </span>
                </td>
                <td>{Number(p.prixParticulier).toLocaleString()}</td>
                <td className="price-reseller">{Number(p.prixRevendeur).toLocaleString()}</td>
                <td>
                  <button className="edit-action-btn" onClick={() => openEditModal(p)}>
                    <Edit3 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Inventory;