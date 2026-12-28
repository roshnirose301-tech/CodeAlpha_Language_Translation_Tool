import { Routes, Route } from "react-router-dom";
import Translator from "@/pages/Translator";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Translator />} />
      <Route path="*" element={<Translator />} />
    </Routes>
  );
}
