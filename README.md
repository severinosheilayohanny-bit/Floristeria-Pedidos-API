<div align="center">

<img src="Floristeria.Web/wwwroot/images/branding/floralia-logo.png" alt="Floralia" width="260">

# Floralia

### Cada flor cuenta una historia.

Sistema de gestión de productos florales, clientes, pedidos y entregas.

![.NET](https://img.shields.io/badge/.NET-10-512BD4?style=flat-square)
![CSharp](https://img.shields.io/badge/C%23-Backend-239120?style=flat-square)
![SQL Server](https://img.shields.io/badge/SQL%20Server-Database-CC2927?style=flat-square)
![JavaScript](https://img.shields.io/badge/JavaScript-Frontend-F7DF1E?style=flat-square)
![Estado](https://img.shields.io/badge/Estado-Funcional-819D85?style=flat-square)

**Sheila Yohanny Severino — 2024-1693**

Instituto Tecnológico de las Américas (ITLA)  
Programación II — Proyecto final

</div>

---

## Descripción del proyecto

Floralia es un sistema de gestión administrativa diseñado para facilitar las operaciones principales de una floristería, permitiendo administrar productos, clientes, pedidos, inventario y entregas desde una interfaz web centralizada.

El sistema integra una aplicación web con una API REST desarrollada en ASP.NET Core, utilizando SQL Server como motor de base de datos.

Este proyecto fue desarrollado como parte de la asignatura Programación II, aplicando programación orientada a objetos, arquitectura por capas, patrones de diseño, acceso a datos, lógica de negocio y comunicación entre aplicaciones mediante HTTP.

## Funcionalidades

### Dashboard administrativo

- Indicadores generales de productos, clientes, pedidos y entregas.
- Resumen de importes de pedidos completados y activos.
- Distribución de pedidos por estado.
- Alertas de inventario bajo.
- Seguimiento de entregas activas.
- Consulta de pedidos recientes.
- Accesos rápidos a las operaciones principales.

### Gestión de productos

- Registro, consulta, edición y eliminación de productos.
- Administración de precios, existencias y disponibilidad.
- Carga y visualización de fotografías.
- Búsqueda y filtrado de productos.
- Protección contra la eliminación de productos asociados a pedidos.

### Gestión de clientes

- Registro y actualización de información de clientes.
- Administración de nombres, correos, teléfonos y direcciones.
- Búsqueda y filtrado de clientes.
- Validación de los datos ingresados.
- Protección de clientes con pedidos asociados.

### Gestión de pedidos

- Registro de pedidos con múltiples productos.
- Selección de clientes y productos disponibles.
- Cálculo automático de subtotales y totales.
- Validación de existencias.
- Descuento automático del inventario.
- Restauración de existencias al cancelar pedidos.
- Consulta de los detalles de cada pedido.
- Administración de estados: pendiente, confirmado, completado y cancelado.
- Protección de pedidos finalizados.

### Gestión de entregas

- Programación de entregas a domicilio.
- Administración de direcciones y fechas.
- Seguimiento del estado de cada entrega.
- Validación de pedidos asociados.
- Prevención de entregas duplicadas.
- Registro de la fecha real de entrega.
- Actualización automática del pedido al completar su entrega.

## Tecnologías utilizadas

| Tecnología | Aplicación |
|---|---|
| C# | Desarrollo del backend |
| .NET 10 | Plataforma de desarrollo |
| ASP.NET Core Web API | Servicios REST |
| Entity Framework Core | Acceso a datos y persistencia |
| SQL Server | Base de datos relacional |
| HTML5 | Estructura de la interfaz |
| CSS3 | Diseño visual y adaptable |
| JavaScript | Interactividad y comunicación HTTP |
| Fetch API | Consumo de los servicios REST |
| Lucide | Iconografía de la interfaz |
| Swagger | Documentación y pruebas de la API |
| Visual Studio 2026 | Entorno de desarrollo |
| Git y GitHub | Control de versiones |

## Arquitectura del sistema

La solución está organizada en cinco proyectos, separando las responsabilidades de presentación, comunicación, lógica de negocio, dominio y persistencia.

```mermaid
flowchart TD
    WEB["Floristeria.Web"]
    API["Floristeria.API"]
    APP["Floristeria.Application"]
    DOM["Floristeria.Domain"]
    INF["Floristeria.Infrastructure"]
    DB[("SQL Server")]

    WEB -->|HTTP / JSON| API
    API --> APP
    APP -->|Contratos| DOM
    API -. Inyección de dependencias .-> INF
    INF -->|Implementación de repositorios| DOM
    INF -->|Entity Framework Core| DB
```

### Floristeria.Web

Capa de presentación del sistema.

Contiene la interfaz administrativa de Floralia, desarrollada con HTML, CSS y JavaScript. Consume los servicios de la API mediante solicitudes HTTP, sin acceder directamente a la base de datos.

### Floristeria.API

Capa encargada de exponer los servicios REST.

- Controladores HTTP.
- Configuración de servicios.
- Inyección de dependencias.
- Configuración de CORS.
- Migraciones de Entity Framework Core.
- Documentación interactiva mediante Swagger.
- Administración de archivos estáticos y fotografías.

### Floristeria.Application

Capa encargada de los servicios y la lógica de negocio.

- Contract: interfaces de servicios.
- Core: clases base y modelos de respuesta.
- Dtos: objetos de transferencia de datos.
- Service: implementación de los servicios.

### Floristeria.Domain

Capa que representa las entidades y los contratos principales del negocio.

Entidades:

- Product
- Customer
- Order
- OrderDetail
- Delivery

También contiene las interfaces de los repositorios.

### Floristeria.Infrastructure

Capa responsable del acceso a datos y la persistencia.

- Context: ApplicationDbContext.
- Repositories: implementación de los repositorios.
- Interfaces: contratos específicos de infraestructura.
- Models: modelos utilizados en consultas.

## Programación orientada a objetos

Durante el desarrollo del sistema se aplicaron los siguientes conceptos:

- Clases y objetos.
- Constructores.
- Encapsulamiento.
- Herencia.
- Abstracción.
- Polimorfismo.
- Clases abstractas.
- Métodos abstractos.
- Sobrecarga de métodos.
- Implementación de interfaces.

La clase abstracta BaseService permite reutilizar comportamientos comunes entre los servicios, mientras que las interfaces facilitan la separación de responsabilidades y la inyección de dependencias.

## Patrones y prácticas de diseño

- Patrón Repository.
- Capa de servicios.
- Inyección de dependencias.
- Data Transfer Objects (DTO).
- Separación de responsabilidades.
- Arquitectura por capas.
- Comunicación cliente-servidor mediante REST.
- Gestión transaccional de operaciones relacionadas.

## Base de datos

El sistema utiliza SQL Server con Entity Framework Core y migraciones Code First.

Las relaciones principales son:

- Un cliente puede tener múltiples pedidos.
- Un pedido puede contener múltiples detalles.
- Un producto puede aparecer en múltiples detalles de pedidos.
- Un pedido puede tener una entrega asociada de manera opcional.

Las operaciones de registro y cancelación de pedidos utilizan transacciones para mantener la consistencia del inventario.

## Endpoints principales

| Módulo | Ruta | Operaciones |
|---|---|---|
| Productos | `/api/Products` | GET, POST, PUT, DELETE |
| Clientes | `/api/Customers` | GET, POST, PUT, DELETE |
| Pedidos | `/api/Orders` | GET, POST, PUT, DELETE |
| Entregas | `/api/Deliveries` | GET, POST, PUT, DELETE |
| Resúmenes | `/api/Orders/summaries` | GET |
| Fotografías | `/api/Images/products` | POST |

Las operaciones individuales de consulta, actualización y eliminación utilizan el identificador correspondiente en la ruta.

La API utiliza códigos de estado HTTP para comunicar los resultados de las operaciones y las validaciones del sistema.

## Instalación y ejecución

### Requisitos previos

- Visual Studio 2026.
- SDK de .NET 10.
- Carga de trabajo de ASP.NET y desarrollo web.
- SQL Server Express o una instancia compatible de SQL Server.
- SQL Server Management Studio, recomendado para administrar la base de datos.

### 1. Clonar el repositorio

```bash
git clone https://github.com/severinosheilayohanny-bit/Floristeria-Pedidos-API.git
cd Floristeria-Pedidos-API
```

### 2. Abrir la solución

Abrir el archivo `Floristeria.slnx` en Visual Studio y restaurar las dependencias NuGet.

### 3. Configurar la conexión

La cadena de conexión se encuentra en:

`Floristeria.API/appsettings.json`

Configuración predeterminada:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=.\\SQLEXPRESS;Database=FloristeriaDB;Trusted_Connection=True;TrustServerCertificate=True;"
  }
}
```

Si se utiliza una instancia diferente de SQL Server, modificar el valor de `Server` según la configuración del equipo.

### 4. Crear la base de datos

Abrir la consola del Administrador de paquetes NuGet en Visual Studio:

Tools > NuGet Package Manager > Package Manager Console

Ejecutar:

```powershell
Update-Database -Project Floristeria.API -StartupProject Floristeria.API
```

Este comando aplica las migraciones existentes y crea la estructura de la base de datos.

### 5. Cargar los datos de demostración

Abrir SQL Server Management Studio y seleccionar la base de datos `FloristeriaDB`.

Ejecutar el archivo:

`database/DemoData.sql`

Este paso es opcional y permite utilizar registros de demostración para explorar las funcionalidades del sistema.

El script debe ejecutarse únicamente sobre una base de datos recién creada y sin registros comerciales existentes.

### 6. Configurar los proyectos de inicio

Configurar la solución para ejecutar simultáneamente:

- Floristeria.API
- Floristeria.Web

Seleccionar el perfil de inicio `Floralia - Full System`, si está disponible, o configurar ambos proyectos manualmente con sus perfiles HTTPS.

### 7. Ejecutar el sistema

Presionar F5 en Visual Studio.

| Aplicación | Dirección |
|---|---|
| Floralia Web | https://localhost:7203 |
| API REST | https://localhost:7024 |
| Swagger | https://localhost:7024/swagger/index.html |

La aplicación web y la API deben permanecer en ejecución simultáneamente.

Si se modifican los puertos, actualizar también la dirección de la API en `Floristeria.Web/wwwroot/js/api.js` y la configuración de CORS en `Floristeria.API/Program.cs`.

## Pruebas y verificaciones

Durante el desarrollo se realizaron pruebas funcionales y de integración para comprobar:

- Registro, consulta, actualización y eliminación de datos.
- Comunicación entre la interfaz web y la API.
- Validación de datos incorrectos.
- Control automático de inventario.
- Restauración de existencias.
- Protección de registros relacionados.
- Gestión de pedidos y entregas.
- Actualización de indicadores administrativos.
- Persistencia de datos después de reiniciar el sistema.
- Respuestas HTTP mediante Swagger.
- Compilación exitosa de los cinco proyectos.

## Identidad visual

Floralia cuenta con una identidad visual propia, inspirada en la naturaleza y el comercio floral.

La interfaz utiliza tonos rosados, verdes y crema, acompañados de elementos visuales que facilitan la navegación y mantienen una presentación consistente entre los diferentes módulos.

La documentación interactiva de Swagger también incorpora la identidad visual del proyecto.

## Organización del repositorio

El desarrollo se realizó mediante ramas de trabajo para mantener el historial de las asignaciones y las funcionalidades implementadas.

| Rama | Propósito |
|---|---|
| main | Versión estable del proyecto |
| develop | Implementación correspondiente a la Tarea 3 |
| application | Implementación correspondiente a la Tarea 4 |
| final-project | Desarrollo e integración del proyecto final |
| feature/* | Desarrollo de funcionalidades específicas |

### Historial de Pull Requests

- [PR #5 — Productos](../../pull/5)
- [PR #6 — Clientes](../../pull/6)
- [PR #7 — Pedidos](../../pull/7)
- [PR #8 — Entregas](../../pull/8)
- [PR #9 — Domain e Infrastructure](../../pull/9)

## Entregables del proyecto final

- [Documentación final del proyecto](DOCUMENTACION/Prog2_csharp_martes_ProyectoFinal_SheilaSeverino_20241693.pdf)
- [Presentación de Floralia](DOCUMENTACION/Floralia_Presentacion_del_Proyecto_Final.pdf)
- [Video de presentación y demostración en YouTube](https://www.youtube.com/watch?v=PCxMEi3KgTY)
- [Video de presentación y demostración en DRIVE - si es necesario](https://drive.google.com/file/d/1sp2KSn7hnpxwS9Mm5nkh8l651ETaSOUo/view?usp=sharing)

## Alcance del proyecto

Floralia fue desarrollado con fines académicos y está diseñado para ejecutarse en un entorno local de demostración.

El sistema se concentra en la gestión administrativa de una floristería.

## Autora

**Sheila Yohanny Severino**  
Matrícula: 2024-1693  
Carrera: Desarrollo de Software  
Asignatura: Programación II  
Institución: Instituto Tecnológico de las Américas (ITLA)  
Año: 2026

---

<div align="center">

<img src="Floristeria.Web/wwwroot/images/branding/floralia-isotipo.png" alt="Floralia" width="65">

**Hecho para florecer.**

</div>
