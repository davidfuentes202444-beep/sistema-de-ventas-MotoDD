const CLAVES_PERFILES = {
  vendedor: 'VEND-2026',
  cajera: 'CAJA-2026',
  admin: 'ADMIN-2026'
};

function exigirAccesoPerfil(perfil) {
  const keySession = `mrjdd_auth_${perfil}`;
  if (sessionStorage.getItem(keySession) === 'ok') return true;

  const claveCorrecta = CLAVES_PERFILES[perfil];
  const ingresada = prompt(`Acceso ${perfil.toUpperCase()} · Moto Repuestos Jesús DD\nIngresa la clave del perfil:`);
  if (ingresada === claveCorrecta) {
    sessionStorage.setItem(keySession, 'ok');
    return true;
  }
  alert('Clave incorrecta.');
  location.href = 'index.html';
  return false;
}

function cerrarSesionPerfil(perfil) {
  sessionStorage.removeItem(`mrjdd_auth_${perfil}`);
  location.href = 'index.html';
}
