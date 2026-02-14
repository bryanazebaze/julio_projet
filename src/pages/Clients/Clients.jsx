import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, onSnapshot, addDoc, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { UserPlus, Mail, Phone, Tag, X, Edit2, Trash2 } from 'lucide-react';
import './Clients.css';

const Clients = () => {
  const [clients, setClients] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentClientId, setCurrentClientId] = useState(null);
  const [formData, setFormData] = useState({
    nom: '',
    email: '',
    telephone: '',
    type: 'Client Simple'
  });

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'clients'), (snapshot) => {
      setClients(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editMode) {
        await updateDoc(doc(db, 'clients', currentClientId), formData);
      } else {
        await addDoc(collection(db, 'clients'), formData);
      }
      handleCloseModal();
    } catch (error) {
      console.error("Erreur:", error);
    }
  };

  const openEditModal = (client) => {
    setEditMode(true);
    setCurrentClientId(client.id);
    setFormData({
      nom: client.nom,
      email: client.email || '',
      telephone: client.telephone || '',
      type: client.type || 'Client Simple'
    });
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditMode(false);
    setCurrentClientId(null);
    setFormData({ nom: '', email: '', telephone: '', type: 'Client Simple' });
  };

  const handleDelete = async (id) => {
    if (window.confirm("Supprimer ce client ?")) {
      await deleteDoc(doc(db, 'clients', id));
    }
  };

  const getInitiale = (name) => name ? name.charAt(0).toUpperCase() : '?';

  return (
    <div className="clients-page">
      <div className="clients-header">
        <h2 className="page-title">Clients</h2>
        <button className="btn-primary-elegant" onClick={() => setShowModal(true)}>
          <UserPlus size={18} /> <span className="btn-text">Ajouter</span>
        </button>
      </div>

      <div className="clients-container">
        <table className="clients-table">
          <thead>
            <tr>
              <th>Client</th>
              <th>Contact</th>
              <th>Type</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {clients.map((client) => (
              <tr key={client.id} className="client-row">
                <td data-label="Client" className="col-name">
                  <div className="avatar">{getInitiale(client.nom)}</div>
                  <span className="client-name">{client.nom}</span>
                </td>
                <td data-label="Contact" className="col-contact">
                  <div className="contact-wrapper">
                    {client.email && <div className="contact-info"><Mail size={12} /> {client.email}</div>}
                    {client.telephone && <div className="contact-info"><Phone size={12} /> {client.telephone}</div>}
                  </div>
                </td>
                <td data-label="Type" className="col-type">
                  <span className={`type-tag ${client.type === 'Revendeur' ? 'revendeur' : 'simple'}`}>
                    {client.type}
                  </span>
                </td>
                <td data-label="Actions" className="cell-actions">
                  <button className="action-btn edit" onClick={() => openEditModal(client)}><Edit2 size={14} /></button>
                  <button className="action-btn delete" onClick={() => handleDelete(client.id)}><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content premium-modal">
            <div className="modal-header">
              <h3>{editMode ? "Modifier Client" : "Nouveau Client"}</h3>
              <X className="close-btn" onClick={handleCloseModal} />
            </div>
            <form onSubmit={handleSubmit} className="form-premium">
              <div className="form-group">
                <label>Nom ou Entreprise</label>
                <input 
                  type="text" required value={formData.nom}
                  onChange={e => setFormData({...formData, nom: e.target.value})}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Email</label>
                  <input 
                    type="email" value={formData.email}
                    onChange={e => setFormData({...formData, email: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label>Téléphone</label>
                  <input 
                    type="tel" value={formData.telephone}
                    onChange={e => setFormData({...formData, telephone: e.target.value})}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Profil de tarification</label>
                <select 
                  value={formData.type}
                  onChange={e => setFormData({...formData, type: e.target.value})}
                >
                  <option value="Client Simple">Client Simple (Prix Particulier)</option>
                  <option value="Revendeur">Revendeur (Prix Revendeur)</option>
                </select>
              </div>
              <button type="submit" className="btn-validate">
                {editMode ? "Enregistrer" : "Créer le client"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Clients;