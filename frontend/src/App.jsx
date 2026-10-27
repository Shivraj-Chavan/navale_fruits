import React from "react";
import { Routes, Route } from "react-router-dom";
import Storefront from "./pages/Storefront";
import AdminPanel from "./pages/AdminPanel";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Storefront />} />
      <Route path="/admin" element={<AdminPanel />} />
    </Routes>
  );
}

