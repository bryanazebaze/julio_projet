import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, increment, serverTimestamp, setDoc, query, orderBy } from 'firebase/firestore';
import { Trash2, Edit3, X, FileText, Download, Share2, CheckCircle, Package } from 'lucide-react';
import './Orders.css';

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isNegoOpen, setIsNegoOpen] = useState(false);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [newTotal, setNewTotal] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'commandes'), orderBy('createdAt', 'desc'));
    const unsubOrders = onSnapshot(q, (snap) => {
      setOrders(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    const unsubProducts = onSnapshot(collection(db, 'produits'), (snap) => {
      setProducts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return () => { unsubOrders(); unsubProducts(); };
  }, []);

  // --- LOGIQUE MODIFICATION PRIX ---
  const openNego = (order) => {
    setSelectedOrder(order);
    setNewTotal(order.totalNegocie || order.total || 0);
    setIsNegoOpen(true);
  };

  const saveNego = async () => {
    await updateDoc(doc(db, 'commandes', selectedOrder.id), {
      totalNegocie: Number(newTotal),
      updatedAt: serverTimestamp()
    });
    setIsNegoOpen(false);
  };

  // --- LOGIQUE ENCAISSEMENT ---
  const validateOrder = async (order) => {
    if (!window.confirm("Valider l'encaissement et déduire du stock ?")) return;
    const finalPrice = order.totalNegocie || order.total || 0;
    
    await setDoc(doc(db, 'clients', order.client?.telephone), {
      nom: order.client?.nom,
      telephone: order.client?.telephone,
      totalAchats: increment(finalPrice),
      lastPurchase: serverTimestamp()
    }, { merge: true });

    for (const item of order.items || []) {
      const p = products.find(prod => prod.sku === item.sku);
      if (p) await updateDoc(doc(db, 'produits', p.id), { stock: increment(-item.quantite) });
    }
    await updateDoc(doc(db, 'commandes', order.id), { statut: "Payée" });
  };

  // --- LOGIQUE PDF & PARTAGE NATIF ---
  const generatePDFOptions = (filename) => ({
    margin: 10,
    filename: filename,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
  });

  const handleDownload = () => {
    const element = document.getElementById('invoice-capture');
    window.html2pdf().set(generatePDFOptions(`Facture_${selectedOrder.client?.nom}.pdf`)).from(element).save();
  };

  const handleNativeShare = async () => {
    setIsGenerating(true);
    const element = document.getElementById('invoice-capture');
    try {
      const pdfBlob = await window.html2pdf().set(generatePDFOptions('temp.pdf')).from(element).output('blob');
      const file = new File([pdfBlob], `Facture_${selectedOrder.client?.nom}.pdf`, { type: 'application/pdf' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Facture Marché Déco',
          text: `Bonjour ${selectedOrder.client?.nom}, voici votre facture.`
        });
      } else {
        alert("Le partage de fichiers n'est pas supporté sur ce navigateur.");
      }
    } catch (error) {
      console.error("Erreur de partage:", error);
    }
    setIsGenerating(false);
  };

  if (loading) return <div className="loader-screen">Chargement des ventes...</div>;

  return (
    <div className="orders-container">
      <header className="orders-top-bar">
        <div>
          <h1>Ventes & Factures</h1>
          <p>{orders.length} transactions au total</p>
        </div>
      </header>

      {/* --- VUE DESKTOP (TABLEAU) --- */}
      <div className="pc-view">
        <div className="glass-card">
          <table className="orders-table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Détails Articles</th>
                <th>Montant Final</th>
                <th>Statut</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(order => (
                <tr key={order.id}>
                  <td>
                    <div className="u-info">
                      <span className="u-name">{order.client?.nom}</span>
                      <span className="u-tel">{order.client?.telephone}</span>
                    </div>
                  </td>
                  <td>
                    <div className="items-row">
                      {order.items?.map((it, i) => (
                        <span key={i} className="it-badge">{it.sku} <b>x{it.quantite}</b></span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <div className="price-tag">
                      {(order.totalNegocie || order.total || 0).toLocaleString()} F
                    </div>
                  </td>
                  <td>
                    <span className={`stat-pill ${order.statut === 'Payée' ? 'is-paid' : 'is-pending'}`}>
                      {order.statut}
                    </span>
                  </td>
                  <td className="text-right">
                    <div className="btns-group">
                      <button className="btn-circ blue" onClick={() => { setSelectedOrder(order); setIsInvoiceOpen(true); }}><FileText size={18}/></button>
                      {order.statut !== "Payée" && (
                        <>
                          <button className="btn-circ gray" onClick={() => openNego(order)}><Edit3 size={18}/></button>
                          <button className="btn-action-main" onClick={() => validateOrder(order)}>Encaisser</button>
                        </>
                      )}
                      <button className="btn-circ red" onClick={() => deleteDoc(doc(db, 'commandes', order.id))}><Trash2 size={18}/></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- VUE MOBILE (CARDS) --- */}
      <div className="mobile-view">
        {orders.map(order => (
          <div key={order.id} className="order-m-card">
            <div className="m-card-head">
              <div className="u-info">
                <span className="u-name">{order.client?.nom}</span>
                <span className={`m-stat-dot ${order.statut === 'Payée' ? 'bg-green' : 'bg-orange'}`}></span>
              </div>
              <button className="btn-circ blue" onClick={() => { setSelectedOrder(order); setIsInvoiceOpen(true); }}><FileText size={20}/></button>
            </div>
            
            <div className="m-card-body">
              {order.items?.map((it, i) => (
                <div key={i} className="m-item-line">
                  <Package size={14} /> <span>{it.sku}</span> <b>x{it.quantite}</b>
                </div>
              ))}
            </div>

            <div className="m-card-footer">
              <div className="m-price">{(order.totalNegocie || order.total || 0).toLocaleString()} FCFA</div>
              <div className="m-btns">
                {order.statut !== "Payée" ? (
                  <>
                    <button className="m-btn-nego" onClick={() => openNego(order)}>Modifier Prix</button>
                    <button className="m-btn-val" onClick={() => validateOrder(order)}>Encaisser</button>
                  </>
                ) : (
                  <span className="paid-label"><CheckCircle size={14}/> Payée</span>
                )}
                <button className="btn-circ red" onClick={() => deleteDoc(doc(db, 'commandes', order.id))}><Trash2 size={18}/></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* --- MODALE FACTURE --- */}
      {isInvoiceOpen && selectedOrder && (
        <div className="modal-overlay" onClick={() => setIsInvoiceOpen(false)}>
          <div className="invoice-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-top">
              <h3>Prêt à envoyer</h3>
              <button className="close-btn" onClick={() => setIsInvoiceOpen(false)}><X/></button>
            </div>

            <div className="preview-area">
              <div id="invoice-capture" className="real-invoice-doc">
                <div className="inv-header">
                  <h2>MARCHÉ DÉCO</h2>
                  <p>Facture N°{selectedOrder.id.slice(-5).toUpperCase()}</p>
                </div>
                <div className="inv-meta">
                  <p><b>Client:</b> {selectedOrder.client?.nom}</p>
                  <p><b>Date:</b> {new Date().toLocaleDateString()}</p>
                </div>
                <div className="inv-table">
                  {selectedOrder.items?.map((it, i) => (
                    <div key={i} className="inv-tr">
                      <span>{it.sku} x{it.quantite}</span>
                    </div>
                  ))}
                </div>
                <div className="inv-total">
                  TOTAL: {(selectedOrder.totalNegocie || selectedOrder.total).toLocaleString()} FCFA
                </div>
              </div>
            </div>

            <div className="modal-actions">
              <button className="btn-share-native" onClick={handleNativeShare} disabled={isGenerating}>
                {isGenerating ? "Préparation..." : <><Share2 size={20}/> Partager via...</>}
              </button>
              <button className="btn-download-pdf" onClick={handleDownload}>
                <Download size={20}/> Télécharger PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- MODALE NÉGOCIATION --- */}
      {isNegoOpen && (
        <div className="modal-overlay" onClick={() => setIsNegoOpen(false)}>
          <div className="nego-sheet" onClick={e => e.stopPropagation()}>
            <h3>Ajuster le montant</h3>
            <div className="nego-input-wrapper">
              <input type="number" value={newTotal} onChange={e => setNewTotal(e.target.value)} autoFocus />
              <span>FCFA</span>
            </div>
            <button className="btn-save-nego" onClick={saveNego}>Confirmer le nouveau prix</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Orders;