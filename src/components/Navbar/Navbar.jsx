import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { auth } from "../../services/firebase"; // Import de auth
import { signOut } from "firebase/auth";
import { 
  LayoutDashboard, Package, ShoppingCart, 
  Users, BarChart3, Menu, X, LogOut, UserCircle 
} from "lucide-react";
import "./Navbar.css";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const user = auth.currentUser;

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/"); // Redirige vers la page de connexion
    } catch (error) {
      console.error("Erreur de déconnexion:", error);
    }
  };

  const menuItems = [
    { name: "Tableau de bord", path: "/dashboard", icon: <LayoutDashboard size={20} /> },
    { name: "Inventaire", path: "/inventaire", icon: <Package size={20} /> },
    { name: "Commandes", path: "/commandes", icon: <ShoppingCart size={20} /> },
    { name: "Gestion des Clients", path: "/clients", icon: <Users size={20} /> },
    { name: "Rapports", path: "/rapports", icon: <BarChart3 size={20} /> },
  ];

  return (
    <>
      <button className="mobile-menu-btn" onClick={() => setIsOpen(true)}>
        <Menu size={24} />
      </button>

      {isOpen && <div className="sidebar-overlay" onClick={() => setIsOpen(false)}></div>}

      <div className={`sidebar ${isOpen ? "open" : ""}`}>
        <div className="sidebar-header">
          <div className="header-flex">
            <h1>Décoration Murale</h1>
            <button className="close-menu-btn" onClick={() => setIsOpen(false)}>
              <X size={24} />
            </button>
          </div>
          <p>Back-Office Admin</p>
        </div>

        <nav className="nav-menu">
          {menuItems.map((item) => (
            <NavLink 
              key={item.path} 
              to={item.path} 
              className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}
              onClick={() => setIsOpen(false)}
            >
              <div className="icon-container">{item.icon}</div>
              <span>{item.name}</span>
            </NavLink>
          ))}
        </nav>

        {/* --- ZONE PROFIL & DECONNEXION --- */}
        <div className="sidebar-footer">
          <div className="user-info">
            <UserCircle size={32} className="user-icon" />
            <div className="user-details">
              <span className="user-email">{user?.email?.split('@')[0] || 'Utilisateur'}</span>
              <span className="user-status">En ligne</span>
            </div>
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            <LogOut size={20} />
            <span>Déconnexion</span>
          </button>
        </div>
      </div>
    </>
  );
};

export default Navbar;