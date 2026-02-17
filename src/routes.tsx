import { createBrowserRouter } from "react-router-dom";
import App from "./App";
import Dashboard from "./pages/Dashboard";
import { Productos } from "./pages/Productos";
import Stock from "./pages/Stock";
import { Entradas } from "./pages/Entradas";
import { Salidas } from "./pages/Salidas";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: "productos", element: <Productos /> },
      { path: "stock", element: <Stock /> },
      { path: "entradas", element: <Entradas /> },
      { path: "salidas", element: <Salidas /> },
    ],
  },
]);
