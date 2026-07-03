import { Toaster } from "react-hot-toast";

function ToastProvider({ children }) {
  return (
    <>
      {children}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            background: "#0D1117",
            color: "#F0F6FC",
            border: "1px solid #1C2333",
            boxShadow: "0 0 18px rgba(0,245,255,0.12)",
          },
        }}
      />
    </>
  );
}

export default ToastProvider;
