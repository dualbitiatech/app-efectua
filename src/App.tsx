import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Inicio from './pages/Inicio'
import { Bitacora, DetalleVisita, NuevaVisita } from './pages/Bitacora'
import { Comercial, FichaCliente } from './pages/Comercial'
import Gerencial from './pages/Gerencial'
import Prospeccion from './pages/Prospeccion'
import { InformeDetalle, Informes } from './pages/Informes'
import { Formatos, HojaDeRuta } from './pages/Extras'

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Inicio />} />
          <Route path="bitacora" element={<Bitacora />} />
          <Route path="bitacora/nueva" element={<NuevaVisita />} />
          <Route path="bitacora/:id" element={<DetalleVisita />} />
          <Route path="comercial" element={<Comercial />} />
          <Route path="comercial/prospeccion" element={<Prospeccion />} />
          <Route path="comercial/:id" element={<FichaCliente />} />
          <Route path="gerencial" element={<Gerencial />} />
          <Route path="informes" element={<Informes />} />
          <Route path="informes/:id" element={<InformeDetalle />} />
          <Route path="formatos" element={<Formatos />} />
          <Route path="hoja-de-ruta" element={<HojaDeRuta />} />
          <Route path="*" element={<Inicio />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
