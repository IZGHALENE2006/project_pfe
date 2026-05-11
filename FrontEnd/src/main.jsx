import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { Provider } from 'react-redux'
import './index.css'
import { store } from "./store/store.jsx";
import { BrowserRouter } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import "leaflet/dist/leaflet.css";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const googleClientId =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ??
  "288471753326-83mm23is73n99ktfl8o3i0lfel8beg6i.apps.googleusercontent.com";

createRoot(document.getElementById('root')).render(

    <BrowserRouter>
      <Provider store={store}>
          <GoogleOAuthProvider clientId={googleClientId}>
      <App />
      <ToastContainer
        position="top-right"
        autoClose={3200}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        draggable
      />
    </GoogleOAuthProvider>
      
      </Provider>
    </BrowserRouter>
   
)
