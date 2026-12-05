import AppRoutes from "./routes/AppRoutes";
import NetworkStatusBanner from "./components/NetworkStatusBanner";

function App() {
  return (
    <div className="min-h-screen bg-[#f1f5f9] flex justify-center">
      <div className="w-full md:w-md ">
        <NetworkStatusBanner />
        <AppRoutes />
      </div>
    </div>
  );
}

export default App;
