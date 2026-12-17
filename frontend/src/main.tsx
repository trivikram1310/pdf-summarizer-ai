import { createRoot } from "react-dom/client";
import App from "./App";
import Login from "./components/Login";
import "./styles.css";

createRoot(document.getElementById("root")!).render(sessionStorage.getItem("token") ? <App /> : <Login />);
