import MapNavigation from "./components/MapNavigation";
import MapView from "./components/MapView";

function App() {
  return (
    <main className="h-screen w-screen">
      <MapView center={[-74.006, 40.7128]} zoom={11}>
        <MapNavigation resetCenter={[-74.006, 40.7128]} resetZoom={11} />
      </MapView>
    </main>
  );
}

export default App;
