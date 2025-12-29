# Infinity Menu Generator

Generador de menús digitales para restaurantes. Permite crear menús profesionales con preview en tiempo real, optimización automática de imágenes y publicación directa a GitHub.

## Características

- **Formulario completo** para configurar todos los aspectos del menú
- **Preview en tiempo real** del menú mientras se edita
- **Optimización automática de imágenes** (WebP, 200px)
- **Sistema de tokens** para control de acceso
- **Exportación a GitHub** con push automático
- **Almacenamiento en CSV** de todas las configuraciones
- **Panel de administración** para gestión de tokens

## Estructura del Proyecto

```
infinity-menu-generator/
├── README.md
├── generator/
│   ├── index.html              (Interfaz del generador)
│   ├── css/
│   │   ├── reset.css
│   │   ├── variables.css
│   │   └── generator.css
│   ├── js/
│   │   ├── auth.js             (Manejo de tokens)
│   │   ├── form.js             (Lógica del formulario)
│   │   ├── preview.js          (Preview en vivo)
│   │   ├── image-optimizer.js  (Optimización de imágenes)
│   │   ├── github-api.js       (Integración GitHub)
│   │   └── storage.js          (Guardado en CSV)
│   └── admin/
│       └── index.html          (Panel generación de tokens)
│
├── templates/
│   ├── menu-template.html      (Template del menú final)
│   ├── menu-styles.css
│   └── menu-script.js
│
├── data/
│   ├── configuraciones.csv
│   └── tokens.json
│
└── backups/
    └── [carpetas por cliente]
```

## Uso Rápido

### 1. Acceder al Generador

```
https://tu-dominio.com/generator/?token=MASTER-INFINITY-2024
```

### 2. Acceder al Panel de Admin

```
https://tu-dominio.com/generator/admin/?token=MASTER-INFINITY-2024
```

### 3. Tokens de Demo

- **Token Maestro**: `MASTER-INFINITY-2024`
- **Token Demo**: `DEMO-ACCESS-2024`

## Configuración de GitHub

Para habilitar la publicación automática a GitHub:

1. Crear un Personal Access Token en GitHub con permisos `repo`
2. Ir al panel de administración
3. Ingresar el token en la sección "Configuración GitHub"
4. Configurar el propietario/organización

## Tecnologías

- HTML5 semántico
- CSS3 (Grid, Flexbox, Custom Properties)
- JavaScript Vanilla (ES6+)
- GitHub API (para push automático)
- Canvas API (para optimización de imágenes)
- LocalStorage (para persistencia temporal)

## Paleta de Colores

```css
:root {
  --primary: #D2691E;      /* Naranja ladrillo */
  --secondary: #FFD700;    /* Amarillo cálido */
  --dark: #2C3E50;         /* Texto principal */
  --gray: #7F8C8D;         /* Texto secundario */
  --light: #ECF0F1;        /* Fondos claros */
  --success: #27AE60;
  --error: #E74C3C;
  --warning: #F39C12;
}
```

## Secciones del Formulario

1. **Información Básica**: Nombre, WhatsApp, GA4
2. **Empresas con Descuento**: Radio buttons dinámicos
3. **Horarios**: Apertura, cierre, tiempo de preparación
4. **Platillos Principales**: Nombre, precio, imagen
5. **Croissants**: Productos de panadería
6. **Postres**: Productos dulces
7. **Bebidas Calientes**: Cafés, tés
8. **Bebidas Frías**: Jugos, refrescos
9. **Secundarios/Guarniciones**: Complementos
10. **Sugerencias Futuras**: Categorías deseadas
11. **Colores y Branding**: Personalización visual

## Menú Generado

El menú final incluye:

- Vista mobile-first responsive
- Accordion para categorías
- Carrito flotante con validaciones
- Formulario de captura de datos
- Mensaje WhatsApp formateado
- Persistencia en LocalStorage (12h)
- Detección de horario cerrado

## Licencia

Propiedad de Auge Digital. Uso exclusivo para clientes autorizados.

---

Desarrollado con Infinity Menu Generator para Auge Digital
