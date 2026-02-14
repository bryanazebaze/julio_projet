import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebase';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { Calendar, DollarSign, History, ArrowLeftRight, TrendingUp, BarChart3, Globe, Loader2 } from 'lucide-react';
import './Reports.css';

const Reports = () => {
  const [orders, setOrders] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [stats, setStats] = useState({ revenue: 0, profit: 0, count: 0, items: 0 });
  const [globalStats, setGlobalStats] = useState({ totalCapital: 0, totalProfit: 0 });
  const [loading, setLoading] = useState(true);

  const COST_PER_ITEM = 5000; // Ton capital par pièce

  useEffect(() => {
    setLoading(true);
    // On trie par date de création (createdAt)
    const q = query(collection(db, 'commandes'), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      try {
        const ordersData = snapshot.docs.map(doc => {
          const data = doc.data();
          
          // Gestion de la date
          let dateObj = new Date();
          if (data.createdAt && typeof data.createdAt.toDate === 'function') {
            dateObj = data.createdAt.toDate();
          } else if (data.date && typeof data.date.toDate === 'function') {
            dateObj = data.date.toDate();
          }

          // --- CALCULS LOGIQUES ---
          const totalQty = data.items?.reduce((acc, it) => acc + Number(it.quantite || 0), 0) || 0;
          const finalPrice = Number(data.totalNegocie || data.total || 0);
          const orderCapital = totalQty * COST_PER_ITEM;
          const orderProfit = finalPrice - orderCapital;

          return {
            id: doc.id,
            ...data,
            jsDate: dateObj,
            dateFormatted: dateObj.toLocaleDateString('en-CA'),
            calculatedCapital: orderCapital,
            calculatedProfit: orderProfit,
            totalItems: totalQty,
            finalPrice: finalPrice
          };
        });
        
        setOrders(ordersData);

        // --- CALCUL GLOBAL (Toutes les commandes payées) ---
        let totalCap = 0;
        let totalProf = 0;
        ordersData.forEach(o => {
          if (o.statut === 'Payée') {
            totalCap += o.calculatedCapital;
            totalProf += o.calculatedProfit;
          }
        });
        setGlobalStats({ totalCapital: totalCap, totalProfit: totalProf });

        setLoading(false);
      } catch (err) {
        console.error("Erreur de calcul des rapports:", err);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // --- CALCUL DES STATISTIQUES DU JOUR ---
  useEffect(() => {
    const dailyOrders = orders.filter(o => o.dateFormatted === selectedDate && o.statut === 'Payée');
    
    let dailyRev = 0;
    let dailyPrf = 0;
    let dailyItm = 0;

    dailyOrders.forEach(order => {
        dailyRev += order.finalPrice;
        dailyPrf += order.calculatedProfit;
        dailyItm += order.totalItems;
    });

    setStats({
        revenue: dailyRev,
        profit: dailyPrf,
        count: dailyOrders.length,
        items: dailyItm
    });
  }, [selectedDate, orders]);

  if (loading) {
    return (
      <div className="reports-loading-container">
        <div className="loader-content">
          <Loader2 className="spinner-icon" size={48} />
          <p>Analyse des données financières...</p>
        </div>
      </div>
    );
  }

  const currentFilteredOrders = orders.filter(o => o.dateFormatted === selectedDate);

  return (
    <div className="reports-page animate-fade-in">
      {/* Section Performances Mondiales */}
      <div className="global-reports-section">
        <div className="section-title"><Globe size={18} /> <span>Performances Globales</span></div>
        <div className="global-stats-grid">
            <div className="global-stat-card capital">
                <div className="global-stat-icon"><DollarSign size={24} /></div>
                <div className="global-stat-info">
                    <span className="global-label">Capital Total Récupéré</span>
                    <span className="global-value">{globalStats.totalCapital.toLocaleString()} F</span>
                </div>
            </div>
            <div className="global-stat-card profit">
                <div className="global-stat-icon"><TrendingUp size={24} /></div>
                <div className="global-stat-info">
                    <span className="global-label">Bénéfice Net Total</span>
                    <span className="global-value">{globalStats.totalProfit.toLocaleString()} F</span>
                </div>
            </div>
        </div>
      </div>

      {/* Header Statistiques du Jour */}
      <div className="reports-header">
        <h2 className="page-title"><BarChart3 size={20} /> Statistiques du Jour</h2>
        <div className="date-selector">
          <Calendar size={18} />
          <input 
            type="date" 
            value={selectedDate} 
            onChange={(e) => setSelectedDate(e.target.value)} 
          />
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon revenue"><DollarSign size={20} /></div>
          <div className="stat-content">
            <span className="label">Ventes (Jour)</span>
            <span className="value">{stats.revenue.toLocaleString()} F</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon profit"><TrendingUp size={20} /></div>
          <div className="stat-content">
            <span className="label">Bénéfice (Jour)</span>
            <span className="value text-green">{stats.profit.toLocaleString()} F</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon items"><ArrowLeftRight size={20} /></div>
          <div className="stat-content">
            <span className="label">Articles Vendus</span>
            <span className="value">{stats.items}</span>
          </div>
        </div>
      </div>

      <div className="history-section">
        <div className="section-header">
          <h3><History size={18} /> Historique détaillé</h3>
          <span className="date-badge">{selectedDate}</span>
        </div>
        <div className="history-container">
          <table className="history-table">
            <thead>
              <tr>
                <th>Heure</th>
                <th>Client / Articles</th>
                <th>Vente Totale</th>
                <th>Bénéfice Net</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {currentFilteredOrders.map(order => (
                <tr key={order.id} className="history-row highlight">
                  <td data-label="Heure">
                    <div className="date-cell">
                      <span className="time-sub">{order.jsDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                    </div>
                  </td>
                  <td data-label="Client / Articles">
                    <div className="info-cell">
                       <strong>{order.client?.nom || 'Client'}</strong>
                       <small>{order.items?.map(it => it.sku).join(', ')} (x{order.totalItems})</small>
                    </div>
                  </td>
                  <td data-label="Vente Totale" className="text-blue">
                    <strong>{order.finalPrice.toLocaleString()} F</strong>
                  </td>
                  <td data-label="Bénéfice Net" className="text-green">
                    <strong>+{order.calculatedProfit.toLocaleString()} F</strong>
                  </td>
                  <td data-label="Statut">
                    <span className={`status-dot ${order.statut === 'Payée' ? 'paid' : 'pending'}`}>
                      {order.statut}
                    </span>
                  </td>
                </tr>
              ))}
              {currentFilteredOrders.length === 0 && (
                <tr><td colSpan="5" style={{textAlign:'center', padding:'40px', color: '#94a3b8'}}>Aucune vente encaissée à cette date.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Reports;