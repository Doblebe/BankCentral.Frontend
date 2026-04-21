

class Cuenta {
  constructor(tipo, saldoInicial) {
    this._tipo        = tipo;
    this._saldo       = saldoInicial;
    this._movimientos = [];
  }
  get saldo() { return this._saldo; }
  get tipo()  { return this._tipo; }

  consignar(monto) {
    if (monto <= 0) return { ok: false, mensaje: "El monto debe ser mayor a cero." };
    this._saldo += monto;
    this._registrarMovimiento("Consignacion", monto);
    return { ok: true, mensaje: "Consignacion exitosa. Nuevo saldo: $" + this._saldo.toLocaleString() };
  }

  retirar(monto) {
    return { ok: false, mensaje: "Metodo no implementado." };
  }

  _registrarMovimiento(tipo, valor) {
    this._movimientos.unshift({ fecha: new Date().toLocaleString(), tipo, valor });
  }

  obtenerMovimientos() { return this._movimientos; }
}

class CuentaAhorros extends Cuenta {
  constructor() { super("ahorros", 0); }
  retirar(monto) {
    if (monto <= 0) return { ok: false, mensaje: "El monto debe ser mayor a cero." };
    const interes = monto * 0.015;
    const total   = monto + interes;
    if (total > this._saldo) return { ok: false, mensaje: "Saldo insuficiente. Recuerda que se cobra 1.5% de interes. Limite: $" + Math.floor(this._saldo / 1.015).toLocaleString() };
    this._saldo -= total;
    this._registrarMovimiento("Retiro Ahorros (interes 1.5%: $" + interes.toFixed(0) + ")", monto);
    return { ok: true, mensaje: "Retiro exitoso. Interes cobrado: $" + interes.toFixed(0) + ". Nuevo saldo: $" + this._saldo.toLocaleString() };
  }
}

class CuentaCorriente extends Cuenta {
  constructor() { super("corriente", 0); }
  retirar(monto) {
    if (monto <= 0) return { ok: false, mensaje: "El monto debe ser mayor a cero." };
    const limite = this._saldo * 1.20;
    if (monto > limite) return { ok: false, mensaje: "Supera el limite. Puedes retirar hasta $" + limite.toLocaleString() + " (incluye 20% sobregiro)." };
    this._saldo -= monto;
    this._registrarMovimiento("Retiro Corriente", monto);
    return { ok: true, mensaje: "Retiro exitoso. Nuevo saldo: $" + this._saldo.toLocaleString() };
  }
}

class TarjetaCredito extends Cuenta {
  constructor(cupo) {
    super("credito", 0);
    this._cupo = cupo;
  }
  get cupo()           { return this._cupo; }
  get cupoDisponible() { return this._cupo - this._saldo; }

  _calcularTasa(cuotas) {
    if (cuotas <= 2) return 0;
    if (cuotas <= 6) return 0.019;
    return 0.023;
  }

  _calcularCuota(capital, cuotas) {
    const tasa = this._calcularTasa(cuotas);
    if (tasa === 0) return capital / cuotas;
    return (capital * tasa) / (1 - Math.pow(1 + tasa, -cuotas));
  }

  comprar(monto, cuotas) {
    if (monto <= 0)                  return { ok: false, mensaje: "El monto debe ser mayor a cero." };
    if (monto > this.cupoDisponible) return { ok: false, mensaje: "Cupo insuficiente. Disponible: $" + this.cupoDisponible.toLocaleString() };
    const cuotaMensual = this._calcularCuota(monto, cuotas);
    this._saldo += monto;
    this._registrarMovimiento("Compra " + cuotas + " cuotas - Cuota: $" + cuotaMensual.toFixed(0), monto);
    return { ok: true, mensaje: "Compra registrada. Cuota mensual: $" + cuotaMensual.toFixed(0) + ". Deuda total: $" + this._saldo.toLocaleString() };
  }

  pagarDeuda(monto) {
    if (monto <= 0)          return { ok: false, mensaje: "El monto debe ser mayor a cero." };
    if (monto > this._saldo) return { ok: false, mensaje: "El pago supera la deuda ($" + this._saldo.toLocaleString() + ")." };
    this._saldo -= monto;
    this._registrarMovimiento("Pago tarjeta de credito", monto);
    return { ok: true, mensaje: "Pago realizado. Deuda restante: $" + this._saldo.toLocaleString() };
  }

  retirar(monto) {
    return { ok: false, mensaje: "La tarjeta de credito no permite retiros en efectivo." };
  }
}

class Cliente {
  constructor(identificacion, nombre, celular, usuario, contrasena, producto) {
    this.identificacion = identificacion;
    this.nombre         = nombre;
    this.celular        = celular;
    this.usuario        = usuario;
    this._contrasena    = contrasena;
    this.bloqueado      = false;
    this.intentos       = 0;
    if (producto === "ahorros")   this.cuenta = new CuentaAhorros();
    if (producto === "corriente") this.cuenta = new CuentaCorriente();
    if (producto === "credito")   this.cuenta = new TarjetaCredito(5000000);
  }
  autenticar(clave) { return this._contrasena === clave; }
  cambiarContrasena(actual, nueva, confirmar) {
    if (actual !== this._contrasena) return { ok: false, mensaje: "La contrasena actual es incorrecta." };
    if (nueva !== confirmar)         return { ok: false, mensaje: "La nueva contrasena y la confirmacion no coinciden." };
    if (nueva.length < 4)            return { ok: false, mensaje: "La contrasena debe tener al menos 4 caracteres." };
    this._contrasena = nueva;
    return { ok: true, mensaje: "Contrasena cambiada exitosamente." };
  }
}



//  localStorage


function leerUsuarios() {
  const d = localStorage.getItem("bc_usuarios");
  return d ? JSON.parse(d) : [];
}
function guardarUsuarios(u) {
  localStorage.setItem("bc_usuarios", JSON.stringify(u));
}
function buscarUsuario(nombre) {
  return leerUsuarios().find(u => u.usuario === nombre) || null;
}
function guardarSesion(u) {
  localStorage.setItem("bc_sesion", JSON.stringify(u));
}
function leerSesion() {
  const d = localStorage.getItem("bc_sesion");
  return d ? JSON.parse(d) : null;
}
function borrarSesion() {
  localStorage.removeItem("bc_sesion");
}



//  ALERTAS
// textContent cambia elemento
// document.getElementById("mensaje").textContent = "texto"


function mostrarAlerta(id, mensaje, tipo) {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.display = "block";
  el.className     = "alerta alerta-" + tipo;
  // textContent: cambia el texto visible del elemento en el DOM

  el.textContent = mensaje;
}

function ocultarAlerta(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = "none";
}



// REGISTRO 


if (document.getElementById("btnRegistrar")) {

  document.getElementById("btnRegistrar").addEventListener("click", function () {

    // .value: lee lo que el usuario escribio en cada input
    
    const identificacion = document.getElementById("inputIdentificacion").value.trim();
    const nombre         = document.getElementById("inputNombre").value.trim();
    const celular        = document.getElementById("inputCelular").value.trim();
    const usuario        = document.getElementById("inputUsuario").value.trim();
    const contrasena     = document.getElementById("inputContrasena").value;
    const confirmar      = document.getElementById("inputConfirmar").value;
    const producto       = document.getElementById("inputProducto").value;

    if (!identificacion || !nombre || !celular || !usuario || !contrasena || !confirmar || !producto) {
      mostrarAlerta("alerta", "Completa todos los campos.", "error"); return;
    }
    if (contrasena !== confirmar) {
      mostrarAlerta("alerta", "Las contrasenas no coinciden.", "error"); return;
    }
    if (contrasena.length < 4) {
      mostrarAlerta("alerta", "La contrasena debe tener al menos 4 caracteres.", "error"); return;
    }
    if (buscarUsuario(usuario)) {
      mostrarAlerta("alerta", "Ese usuario ya existe. Elige otro.", "error"); return;
    }

    const datos = {
      identificacion, nombre, celular, usuario,
      _contrasena: contrasena,
      bloqueado: false, intentos: 0,
      producto,
      saldo: 0,
      cupo: producto === "credito" ? 6000000 : 0, //monto del credito a la hora de registro
      movimientos: []
    };
    const usuarios = leerUsuarios();
    usuarios.push(datos);
    guardarUsuarios(usuarios);
    mostrarAlerta("alerta", "Cuenta creada. Redirigiendo al login...", "exito");
    setTimeout(() => { window.location.href = "login.html"; }, 2000);
  });
}


// LOGIN (login.html)
// addEventListener("click") para el boton ingresar
// textContent para actualizar el contador de intentos en pantalla


if (document.getElementById("btnIngresar")) {

  document.getElementById("btnIngresar").addEventListener("click", function () {

    const usuario    = document.getElementById("inputUsuario").value.trim();
    const contrasena = document.getElementById("inputContrasena").value;

    // getElementById para modificar
    const contador = document.getElementById("contadorIntentos");
    const bloqDiv  = document.getElementById("cuentaBloqueada");

    if (!usuario || !contrasena) {
      mostrarAlerta("alerta", "Ingresa tu usuario y contrasena.", "error"); return;
    }

    const usuarios = leerUsuarios();
    const idx      = usuarios.findIndex(u => u.usuario === usuario);

    if (idx === -1) {
      mostrarAlerta("alerta", "Usuario no encontrado.", "error"); return;
    }

    const datos = usuarios[idx];

    if (datos.bloqueado) {
      bloqDiv.style.display = "block";
      // textContent: cambia el numero visible del contador a 0
      contador.textContent  = "0";
      document.getElementById("btnIngresar").disabled = true;
      return;
    }

    if (datos._contrasena !== contrasena) {
      datos.intentos++;
      const restantes = 3 - datos.intentos;

      // textContent: actualiza el numero de intentos en el label
      
      contador.textContent = restantes;

      if (datos.intentos >= 3) {
        datos.bloqueado = true;
        bloqDiv.style.display = "block";
        document.getElementById("btnIngresar").disabled = true;
        mostrarAlerta("alerta", "Cuenta bloqueada. Contacta con soporte.", "error");
      } else {
        mostrarAlerta("alerta", "Contrasena incorrecta. Intentos restantes: " + restantes, "advertencia");
      }
      usuarios[idx] = datos;
      guardarUsuarios(usuarios);
      return;
    }

    datos.intentos = 0;
    usuarios[idx]  = datos;
    guardarUsuarios(usuarios);
    guardarSesion(datos);
    mostrarAlerta("alerta", "Bienvenido " + datos.nombre + ". Redirigiendo...", "exito");
    setTimeout(() => { window.location.href = "dashboard.html"; }, 1500);
  });
}




//DASHBOARD 


if (document.getElementById("nombreUsuario")) {

  const sesion = leerSesion();
  if (!sesion) { window.location.href = "login.html"; }

  // textContent: escribe el nombre  dashboard

  document.getElementById("nombreUsuario").textContent = sesion.nombre;

  refrescarSaldoPantalla();

  
  // NAVEGACION DEL SIDEBAR
  // Aplica addEventListener con tres tipos de eventos de la clase:
  //   "click"     -> activa la seccion (como btnclick en eventos.js)
  //   "mouseover" -> resalta el boton al pasar el mouse (como btnMouseOver)
  //   "mouseout"  -> quita el resaltado al salir el mouse
  
  const botonesMenu = document.querySelectorAll(".menu-btn");
  const secciones   = document.querySelectorAll(".seccion");

  botonesMenu.forEach(function (btn) {

//funciones click
    btn.addEventListener("click", function () {
      botonesMenu.forEach(b => b.classList.remove("activo"));
      btn.classList.add("activo");

      secciones.forEach(s => s.classList.remove("activa"));
      const sec = document.getElementById("seccion-" + btn.dataset.seccion);
      if (sec) sec.classList.add("activa");

      if (btn.dataset.seccion === "movimientos") renderizarMovimientos();
      if (btn.dataset.seccion === "perfil")      cargarPerfil();
      if (btn.dataset.seccion === "admin")       cargarAdmin();
      if (btn.dataset.seccion === "credito")     cargarCredito();
    });

    // mouseover: cambia el color del texto al pasar el mouse
    btn.addEventListener("mouseover", function () {
      if (!btn.classList.contains("activo")) {
        btn.style.color = "#00c6ff";
      }
    });

    // mouseout: devuelve el color original al quitar el mouse
    btn.addEventListener("mouseout", function () {
      if (!btn.classList.contains("activo")) {
        btn.style.color = "";
      }
    });

  });

  // Mostrar u ocultar el boton admin segun si el usuario es admin
  const btnAdmin = document.getElementById("btnAdmin");
  if (btnAdmin) {
    btnAdmin.style.display = sesion.usuario === "admin" ? "flex" : "none";
  }

  
  // CERRAR SESION
  // addEventListener("click") en el boton de cerrar sesion
  
  document.getElementById("btnCerrarSesion").addEventListener("click", function () {
    borrarSesion();
    window.location.href = "index.html";
  });

  
  // Funciones auxiliares de persistencia
  
  function refrescarSaldoPantalla() {
    const elSaldo = document.getElementById("saldoValor");
    const elTipo  = document.getElementById("saldoTipo");
    if (elSaldo) {
      // textContent: actualiza el numero del saldo en pantalla
      elSaldo.textContent = sesion.producto === "credito"
        ? "Deuda: $" + sesion.saldo.toLocaleString()
        : "$ " + sesion.saldo.toLocaleString();
    }
    if (elTipo) {
      // textContent: muestra el tipo de cuenta debajo del saldo
      elTipo.textContent = sesion.producto;
    }
  }

  function persistirCambios(nuevoSaldo, movimiento) {
    sesion.saldo = nuevoSaldo;
    if (movimiento) {
      if (!sesion.movimientos) sesion.movimientos = [];
      sesion.movimientos.unshift(movimiento);
    }
    guardarSesion(sesion);
    const usuarios = leerUsuarios();
    const idx = usuarios.findIndex(u => u.usuario === sesion.usuario);
    if (idx !== -1) {
      usuarios[idx].saldo = nuevoSaldo;
      if (movimiento) {
        if (!usuarios[idx].movimientos) usuarios[idx].movimientos = [];
        usuarios[idx].movimientos.unshift(movimiento);
      }
      guardarUsuarios(usuarios);
    }
    refrescarSaldoPantalla();
  }

  function nuevoMov(tipo, valor) {
    return { fecha: new Date().toLocaleString(), tipo, valor };
  }

  
  // CONSIGNAR
  // addEventListener("click") en el boton consignar
  // .value para leer el monto del input

  
  document.getElementById("btnConsignar").addEventListener("click", function () {
  
    const monto = parseFloat(document.getElementById("montoConsignar").value);

    if (!monto || monto <= 0) {
      mostrarAlerta("alertaConsignar", "Ingresa un monto valido mayor a cero.", "error"); return;
    }
    if (sesion.producto === "credito") {
      mostrarAlerta("alertaConsignar", "Para la tarjeta de credito usa la seccion 'Tarjeta de Credito'.", "advertencia"); return;
    }
    persistirCambios(sesion.saldo + monto, nuevoMov("Consignacion", monto));
 
    document.getElementById("montoConsignar").value = "";
    mostrarAlerta("alertaConsignar", "Consignacion exitosa. Nuevo saldo: $" + sesion.saldo.toLocaleString(), "exito");
  });

 
  // RETIRAR
  // switch para manejar el comportamiento segun el tipo de cuenta
  
  
  document.getElementById("btnRetirar").addEventListener("click", function () {
    const monto = parseFloat(document.getElementById("montoRetirar").value);

    if (!monto || monto <= 0) {
      mostrarAlerta("alertaRetirar", "Ingresa un monto valido mayor a cero.", "error"); return;
    }

    // switch: ejecuta logica diferente segun el tipo de cuenta del usuario
   
    // segun el signo que recibe. Aqui el "signo" es el tipo de cuenta.
    switch (sesion.producto) {

      case "ahorros":
        // Cuenta Ahorros: cobra 1.5% de interes al momento del retiro
        const interesAhorros = monto * 0.015;
        const totalAhorros   = monto + interesAhorros;
        if (totalAhorros > sesion.saldo) {
          mostrarAlerta("alertaRetirar", "Saldo insuficiente. El retiro mas el interes del 1.5% superan tu saldo.", "error");
          return;
        }
        persistirCambios(
          sesion.saldo - totalAhorros,
          nuevoMov("Retiro Ahorros (interes $" + interesAhorros.toFixed(0) + ")", monto)
        );
        // textContent del input limpio
        document.getElementById("montoRetirar").value = "";
        mostrarAlerta("alertaRetirar", "Retiro exitoso. Interes cobrado: $" + interesAhorros.toFixed(0) + ". Nuevo saldo: $" + sesion.saldo.toLocaleString(), "exito");
        break;

      case "corriente":
        // Cuenta Corriente: permite 20% adicional sobre el saldo
        const limiteCorriente = sesion.saldo * 1.20;
        if (monto > limiteCorriente) {
          mostrarAlerta("alertaRetirar", "Supera el limite. Puedes retirar hasta $" + limiteCorriente.toLocaleString() + " (20% sobregiro).", "error");
          return;
        }
        persistirCambios(sesion.saldo - monto, nuevoMov("Retiro Corriente", monto));
        document.getElementById("montoRetirar").value = "";
        mostrarAlerta("alertaRetirar", "Retiro exitoso. Nuevo saldo: $" + sesion.saldo.toLocaleString(), "exito");
        break;

      case "credito":
        // Tarjeta Credito: no permite retiros en efectivo
        mostrarAlerta("alertaRetirar", "La tarjeta de credito no permite retiros. Usa la seccion 'Tarjeta de Credito'.", "error");
        break;

      default:
        // default: tipo de cuenta no reconocido
        mostrarAlerta("alertaRetirar", "Tipo de cuenta no reconocido.", "error");
    }
  });

  
  // TRANSFERIR
  // addEventListener("click") en el boton transferir
  // value para leer los tres campos del formulario
  
  document.getElementById("btnTransferir").addEventListener("click", function () {

    const destUsuario  = document.getElementById("destinoUsuario").value.trim();
    const destProducto = document.getElementById("destinoProducto").value;
    const monto        = parseFloat(document.getElementById("montoTransferir").value);

    if (!destUsuario || !destProducto || !monto || monto <= 0) {
      mostrarAlerta("alertaTransferir", "Completa todos los campos con valores validos.", "error"); return;
    }

    if (destUsuario === sesion.usuario && destProducto === sesion.producto) {
      mostrarAlerta("alertaTransferir", "No puedes transferir al mismo producto.", "error"); return;
    }

    if (sesion.producto === "credito") {
      mostrarAlerta("alertaTransferir", "La tarjeta de credito no puede hacer transferencias.", "error"); return;
    }

    if (monto > sesion.saldo) {
      mostrarAlerta("alertaTransferir", "Saldo insuficiente.", "error"); return;
    }

    const usuarios   = leerUsuarios();
    const idxDestino = usuarios.findIndex(u => u.usuario === destUsuario && u.producto === destProducto);

    if (idxDestino === -1) {
      mostrarAlerta("alertaTransferir", "No existe un usuario con ese nombre y tipo de cuenta.", "error"); return;
    }

    usuarios[idxDestino].saldo = (usuarios[idxDestino].saldo || 0) + monto;
    if (!usuarios[idxDestino].movimientos) usuarios[idxDestino].movimientos = [];
    usuarios[idxDestino].movimientos.unshift(nuevoMov("Transferencia recibida de " + sesion.usuario, monto));
    guardarUsuarios(usuarios);

    persistirCambios(sesion.saldo - monto, nuevoMov("Transferencia a " + destUsuario, monto));

    // Limpia los campos despues de la operacion
    document.getElementById("destinoUsuario").value  = "";
    document.getElementById("destinoProducto").value = "";
    document.getElementById("montoTransferir").value = "";
    mostrarAlerta("alertaTransferir", "Transferencia exitosa. Nuevo saldo: $" + sesion.saldo.toLocaleString(), "exito");
  });

  
  // MOVIMIENTOS
  // textContent para escribir el mensaje "sin movimientos"
  // innerHTML para construir las filas de la tabla dinamicamente
  
  function renderizarMovimientos() {
    const tbody  = document.getElementById("cuerpoMovimientos");
    const sinMov = document.getElementById("sinMovimientos");
    const movs   = sesion.movimientos || [];

    tbody.innerHTML = "";

    if (movs.length === 0) {
      sinMov.style.display = "block";
      return;
    }

    sinMov.style.display = "none";
    movs.forEach(function (m) {
      const tr = document.createElement("tr");
      
      // elemento.textContent para cambiar lo que se ve en pantalla
      const tdFecha = document.createElement("td");
      tdFecha.textContent = m.fecha;
      const tdTipo = document.createElement("td");
      tdTipo.textContent = m.tipo;
      const tdValor = document.createElement("td");
      tdValor.textContent = "$" + Number(m.valor).toLocaleString();
      tr.appendChild(tdFecha);
      tr.appendChild(tdTipo);
      tr.appendChild(tdValor);
      tbody.appendChild(tr);
    });
  }

  
  // TARJETA DE CREDITO
  // addEventListener "click" en los botones comprar y pagar
  // switch para manejar la tasa segun el numero de cuotas
  // textContent para mostrar la info de cupo y deuda
  
  function cargarCredito() {
    if (sesion.producto !== "credito") return;
    const cupo       = sesion.cupo || 7000000;
    const deuda      = sesion.saldo || 0;
    const disponible = cupo - deuda;
    const el         = document.getElementById("creditoInfo");
    if (!el) return;

    // textContent en cada linea de informacion del estado de la tarjeta
    el.innerHTML = "";

    const p1 = document.createElement("p");
    p1.textContent = "Cupo total: $" + cupo.toLocaleString();

    const p2 = document.createElement("p");
    p2.textContent = "Deuda actual: $" + deuda.toLocaleString();

    const p3 = document.createElement("p");
    p3.textContent = "Cupo disponible: $" + disponible.toLocaleString();

    el.appendChild(p1);
    el.appendChild(p2);
    el.appendChild(p3);
  }

  if (document.getElementById("btnComprar")) {
    document.getElementById("btnComprar").addEventListener("click", function () {
      const monto  = parseFloat(document.getElementById("montoCompra").value);
      const cuotas = parseInt(document.getElementById("numeroCuotas").value);

      if (!monto || monto <= 0 || !cuotas || cuotas < 1) {
        mostrarAlerta("alertaCredito", "Ingresa un monto y numero de cuotas validos.", "error"); return;
      }

      const cupo       = sesion.cupo || 5000000;
      const disponible = cupo - sesion.saldo;

      if (monto > disponible) {
        mostrarAlerta("alertaCredito", "Cupo insuficiente. Disponible: $" + disponible.toLocaleString(), "error"); return;
      }

      // switch para calcular la tasa segun el numero de cuotas
      // igual que el switch de operaciones.js que elige la operacion
      // segun el signo. Aqui elegimos la tasa segun las cuotas.
      let tasa;
      switch (true) {
        case (cuotas <= 2):
          tasa = 0;     // sin interes para 1 o 2 cuotas
          break;
        case (cuotas <= 6):
          tasa = 0.019; // 1.9% mensual para 3 a 6 cuotas
          break;
        default:
          tasa = 0.023; // 2.3% mensual para 7 o mas cuotas
      }

      let cuotaMensual;
      if (tasa === 0) {
        cuotaMensual = monto / cuotas;
      } else {
        cuotaMensual = (monto * tasa) / (1 - Math.pow(1 + tasa, -cuotas));
      }

      persistirCambios(
        sesion.saldo + monto,
        nuevoMov("Compra " + cuotas + " cuotas - Cuota mensual: $" + cuotaMensual.toFixed(0), monto)
      );
      document.getElementById("montoCompra").value  = "";
      document.getElementById("numeroCuotas").value = "";
      cargarCredito();
      mostrarAlerta("alertaCredito", "Compra registrada. Cuota mensual: $" + cuotaMensual.toFixed(0) + ". Deuda total: $" + sesion.saldo.toLocaleString(), "exito");
    });
  }

  if (document.getElementById("btnPagarCredito")) {
    document.getElementById("btnPagarCredito").addEventListener("click", function () {
      const monto = parseFloat(document.getElementById("montoPagoCredito").value);

      if (!monto || monto <= 0) {
        mostrarAlerta("alertaCredito", "Ingresa un monto valido.", "error"); return;
      }
      if (monto > sesion.saldo) {
        mostrarAlerta("alertaCredito", "El pago supera la deuda actual: $" + sesion.saldo.toLocaleString(), "error"); return;
      }
      persistirCambios(sesion.saldo - monto, nuevoMov("Pago tarjeta de credito", monto));
      document.getElementById("montoPagoCredito").value = "";
      cargarCredito();
      mostrarAlerta("alertaCredito", "Pago realizado. Deuda restante: $" + sesion.saldo.toLocaleString(), "exito");
    });
  }

  
  // PERFIL
  // addEventListener("click") en guardar perfil
  // value para leer los campos, textContent para actualizar el nombre
 
  function cargarPerfil() {
    // value: carga los datos actuales en los inputs del formulario
    document.getElementById("perfilNombre").value  = sesion.nombre  || "";
    document.getElementById("perfilCelular").value = sesion.celular || "";
  }

  document.getElementById("btnGuardarPerfil").addEventListener("click", function () {
    const nuevoNombre  = document.getElementById("perfilNombre").value.trim();
    const nuevoCelular = document.getElementById("perfilCelular").value.trim();

    if (!nuevoNombre || !nuevoCelular) {
      mostrarAlerta("alertaPerfil", "Los campos no pueden estar vacios.", "error"); return;
    }

    const usuarios = leerUsuarios();
    const idx = usuarios.findIndex(u => u.usuario === sesion.usuario);
    if (idx !== -1) {
      usuarios[idx].nombre  = nuevoNombre;
      usuarios[idx].celular = nuevoCelular;
      guardarUsuarios(usuarios);
    }
    sesion.nombre  = nuevoNombre;
    sesion.celular = nuevoCelular;
    guardarSesion(sesion);

    // textContent: actualiza el nombre en el header sin recargar la pagina
    
    document.getElementById("nombreUsuario").textContent = nuevoNombre;
    mostrarAlerta("alertaPerfil", "Datos actualizados correctamente.", "exito");
  });

 
  // CAMBIAR CONTRASENA
  // addEventListener("click") y value para leer los campos
  
  document.getElementById("btnCambiarContrasena").addEventListener("click", function () {
    const actual    = document.getElementById("claveActual").value;
    const nueva     = document.getElementById("claveNueva").value;
    const confirmar = document.getElementById("claveConfirmar").value;

    if (!actual || !nueva || !confirmar) {
      mostrarAlerta("alertaContrasena", "Completa todos los campos.", "error"); return;
    }
    const usuarios = leerUsuarios();
    const idx = usuarios.findIndex(u => u.usuario === sesion.usuario);
    if (idx === -1) return;

    if (usuarios[idx]._contrasena !== actual) {
      mostrarAlerta("alertaContrasena", "La contrasena actual es incorrecta.", "error"); return;
    }
    if (nueva !== confirmar) {
      mostrarAlerta("alertaContrasena", "La nueva contrasena y la confirmacion no coinciden.", "error"); return;
    }
    if (nueva.length < 4) {
      mostrarAlerta("alertaContrasena", "Minimo 4 caracteres.", "error"); return;
    }

    usuarios[idx]._contrasena = nueva;
    sesion._contrasena        = nueva;
    guardarUsuarios(usuarios);
    guardarSesion(sesion);

    // Limpia los tres campos de contrasena despues de cambiarla
    document.getElementById("claveActual").value    = "";
    document.getElementById("claveNueva").value     = "";
    document.getElementById("claveConfirmar").value = "";
    mostrarAlerta("alertaContrasena", "Contrasena cambiada exitosamente.", "exito");
  });

  
  // ADMIN - CRUD de usuarios
  // addEventListener en el boton agregar
  // textContent para construir el contenido de la tabla

  function cargarAdmin() {
    if (sesion.usuario !== "admin") return;
    const tbody = document.getElementById("adminTablaBody");
    if (!tbody) return;

    // innerHTML vacio para limpiar la tabla antes de repintarla
    tbody.innerHTML = "";
    const usuarios = leerUsuarios();

    if (usuarios.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.setAttribute("colspan", "5");
      td.style.textAlign = "center";
      td.style.color     = "#94a3b8";
      // textContent para el mensaje de tabla vacia
      td.textContent = "No hay usuarios registrados.";
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    usuarios.forEach(function (u, i) {
      const tr = document.createElement("tr");

      // Construye cada celda con textContent
      const tdNombre   = document.createElement("td");
      tdNombre.textContent = u.nombre;

      const tdUsuario  = document.createElement("td");
      tdUsuario.textContent = u.usuario;

      const tdProducto = document.createElement("td");
      tdProducto.textContent = u.producto;

      const tdSaldo    = document.createElement("td");
      tdSaldo.textContent = "$" + (u.saldo || 0).toLocaleString();

      // Celda de acciones con botones de editar y eliminar
      const tdAcciones = document.createElement("td");

      const btnEditar = document.createElement("button");
      btnEditar.textContent = "Editar";
      btnEditar.className   = "btn-admin-accion btn-edit";
      // addEventListener("click") en cada boton de editar
      btnEditar.addEventListener("click", function () { adminEditar(i); });

      const btnEliminar = document.createElement("button");
      btnEliminar.textContent = "Eliminar";
      btnEliminar.className   = "btn-admin-accion btn-del";
      // addEventListener("click") en cada boton de eliminar
      btnEliminar.addEventListener("click", function () { adminEliminar(i); });

      // mouseover en el boton editar para cambiar su apariencia
      btnEditar.addEventListener("mouseover", function () {
        btnEditar.style.background = "#bfdbfe";
      });
      btnEditar.addEventListener("mouseout", function () {
        btnEditar.style.background = "";
      });

      // mouseover en el boton eliminar para cambiar su apariencia
      btnEliminar.addEventListener("mouseover", function () {
        btnEliminar.style.background = "#fecaca";
      });
      btnEliminar.addEventListener("mouseout", function () {
        btnEliminar.style.background = "";
      });

      tdAcciones.appendChild(btnEditar);
      tdAcciones.appendChild(document.createTextNode(" "));
      tdAcciones.appendChild(btnEliminar);

      tr.appendChild(tdNombre);
      tr.appendChild(tdUsuario);
      tr.appendChild(tdProducto);
      tr.appendChild(tdSaldo);
      tr.appendChild(tdAcciones);
      tbody.appendChild(tr);
    });
  }

  // Editar usuario: usa prompt del navegador para pedir los nuevos datos
  window.adminEditar = function (idx) {
    const usuarios    = leerUsuarios();
    const u           = usuarios[idx];
    const nuevoNombre  = prompt("Nuevo nombre para " + u.usuario + ":", u.nombre);
    if (nuevoNombre === null) return;
    const nuevoCelular = prompt("Nuevo celular:", u.celular);
    if (nuevoCelular === null) return;
    if (!nuevoNombre.trim() || !nuevoCelular.trim()) {
      alert("Los campos no pueden estar vacios."); return;
    }
    usuarios[idx].nombre  = nuevoNombre.trim();
    usuarios[idx].celular = nuevoCelular.trim();
    guardarUsuarios(usuarios);
    cargarAdmin();
  };

  // Eliminar usuario: pide confirmacion antes de borrar
  window.adminEliminar = function (idx) {
    const usuarios = leerUsuarios();
    const u        = usuarios[idx];
    if (u.usuario === "admin") {
      alert("No puedes eliminar al administrador."); return;
    }
    if (!confirm("Eliminar usuario '" + u.usuario + "'? Esta accion no se puede deshacer.")) return;
    usuarios.splice(idx, 1);
    guardarUsuarios(usuarios);
    cargarAdmin();
  };

  // Agregar usuario desde el formulario del panel admin
  if (document.getElementById("btnAdminAgregar")) {
    document.getElementById("btnAdminAgregar").addEventListener("click", function () {

      // value para leer cada campo del formulario de admin
      const nombre   = document.getElementById("adminNombre").value.trim();
      const usuario  = document.getElementById("adminUsuario").value.trim();
      const clave    = document.getElementById("adminClave").value;
      const producto = document.getElementById("adminProducto").value;

      if (!nombre || !usuario || !clave || !producto) {
        mostrarAlerta("alertaAdmin", "Completa todos los campos.", "error"); return;
      }
      if (buscarUsuario(usuario)) {
        mostrarAlerta("alertaAdmin", "Ese usuario ya existe.", "error"); return;
      }

      const datos = {
        identificacion: "N/A", nombre, celular: "N/A", usuario,
        _contrasena: clave, bloqueado: false, intentos: 0,
        producto, saldo: 0,
        cupo: producto === "credito" ? 5000000 : 0,
        movimientos: []
      };

      const usuarios = leerUsuarios();
      usuarios.push(datos);
      guardarUsuarios(usuarios);

      // Limpia los campos del formulario despues de agregar
      document.getElementById("adminNombre").value   = "";
      document.getElementById("adminUsuario").value  = "";
      document.getElementById("adminClave").value    = "";
      document.getElementById("adminProducto").value = "";

      mostrarAlerta("alertaAdmin", "Usuario agregado exitosamente.", "exito");
      cargarAdmin();
    });
  }

}
