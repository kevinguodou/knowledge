# Spring 研究专题知识架构

> **研究主线：Spring Framework → Spring Boot → Spring MVC → 扩展机制 → 企业级应用运行架构**  
> **研究重点：Spring 启动流程、Bean 生命周期与扩展机制、Spring MVC HTTP 请求完整处理链路。**
>
> 版本基准：本知识架构以 2026-12-19 为资料核对时间点。主研究版本采用 Spring Framework 7.x、Spring Boot 4.x；历史对照版本包括 Spring Framework 5.2.x、6.x。具体版本应以官方发布页和项目仓库的 release tag 为准。

---

# 目录

1. [研究专题定位与核心问题](#1-研究专题定位与核心问题)
2. [领域整体认知与发展背景](#2-领域整体认知与发展背景)
3. [顶层知识架构](#3-顶层知识架构)
4. [一级二级三级知识模块详解](#4-一级二级三级知识模块详解)
5. [核心概念理论和原理](#5-核心概念理论和原理)
6. [知识模块之间的逻辑关系](#6-知识模块之间的逻辑关系)
7. [经典案例及其理论价值](#7-经典案例及其理论价值)
8. [权威书籍论文课程与资料](#8-权威书籍论文课程与资料)
9. [分阶段研究路线](#9-分阶段研究路线)
10. [总体知识架构图](#10-总体知识架构图)
11. [长期知识库组织建议](#11-长期知识库组织建议)
12. [值得进一步深入研究的关键问题](#12-值得进一步深入研究的关键问题)
13. [专题初始化总结与研究建议](#13-专题初始化总结与研究建议)

---

# 1. 研究专题定位与核心问题

## 1.1 研究领域定义

Spring 是一个围绕 Java 应用程序构建、组织和运行而形成的技术体系。它试图解决的根本问题是：

> 如何将复杂应用中的对象创建、对象依赖、组件生命周期、基础设施集成、Web 请求处理和运行配置，从业务代码中分离出来，并形成可组合、可扩展、可测试的应用架构？

从技术本质上看，Spring 并不只是一个依赖注入框架。它包含多个不同层次的能力：

| 层次 | 核心职责 | 代表技术 |
|---|---|---|
| 对象管理层 | 对象创建、依赖组织、生命周期管理 | IoC、DI、BeanFactory |
| 应用基础设施层 | 资源、事件、类型转换、表达式、配置 | Resource、Event、ConversionService、SpEL |
| 增强与扩展层 | 在对象创建和调用过程中插入扩展逻辑 | BeanPostProcessor、AOP、FactoryBean |
| Web 应用层 | HTTP 请求接收、路由、参数处理、响应生成 | Spring MVC、DispatcherServlet |
| 应用装配层 | 配置加载、自动装配、应用启动、运行管理 | Spring Boot |
| 运行与交付层 | Web 容器、部署、监控、健康检查、原生镜像 | Servlet 容器、Actuator、AOT |

需要特别区分：

- **Spring Framework**：提供核心容器、AOP、事务、Web 等基础能力。
- **Spring MVC**：Spring Framework 的 Web MVC 框架，负责请求分发和响应处理。
- **Spring Boot**：基于 Spring Framework 构建应用的工具与约定体系，负责自动配置、应用启动、依赖管理和运行集成。
- **Spring 生态**：包括 Spring Security、Spring Data、Spring Cloud 等相邻项目，它们依赖或集成 Spring，但并不等同于 Spring Framework 本身。

## 1.2 Spring 产生的根本原因

在没有 Spring 这类容器框架的情况下，一个典型 Java 应用可能存在以下问题：

```java
public class OrderService {

    private final OrderDao orderDao = new JdbcOrderDao();

    public void createOrder() {
        // 业务逻辑
        orderDao.save();
    }
}
```

这里的 `OrderService` 直接决定了使用哪个 `OrderDao` 实现。当系统复杂度上升，会出现一系列问题：

| 问题 | 产生原因 | Spring 对应能力 |
|---|---|---|
| 对象创建分散 | 各个业务类自己创建依赖 | IoC 容器 |
| 实现之间耦合 | 业务代码直接依赖具体实现 | DI、接口抽象 |
| 对象初始化复杂 | 对象需要连接池、配置、代理等初始化工作 | Bean 生命周期 |
| 横切逻辑重复 | 日志、事务、权限、监控散落在业务代码 | AOP、拦截器 |
| 基础设施集成困难 | 数据库、消息队列、Web 容器各自配置 | Spring 集成抽象 |
| 应用配置复杂 | 环境、参数、组件装配分散 | Environment、Spring Boot |
| Web 请求处理混乱 | 路由、参数解析、业务调用和响应处理混杂 | Spring MVC |

Spring 最重要的设计思想是：**将对象的创建和管理权从业务对象转移到容器，将基础设施能力通过统一抽象集成进应用。**

这是理解整个 Spring 体系的第一性原理。

## 1.3 研究边界

### 核心研究范围

Spring Framework 核心容器、Bean 生命周期、AOP、资源与配置体系、事件机制、Spring MVC 请求处理、Spring Boot 启动与自动配置、框架扩展点。

### 关联研究范围

Servlet 规范、Tomcat/Jetty、Java Reflection、动态代理、注解处理、类加载、JDBC、线程模型、HTTP 协议、构建工具与应用部署。

### 暂不深入的范围

Spring Cloud 全套微服务体系、Spring Security 全部安全机制、Spring Data 各数据库模块、Spring Batch、Spring Integration 等。先理解它们与核心容器的连接方式，再按实际需求扩展。

## 1.4 研究目标与最终能力

完成本专题后，应能够：

1. 解释 Spring 容器为什么存在，以及它如何管理对象。
2. 沿着源码追踪 Bean 从定义注册到实例化、注入、初始化的完整过程。
3. 解释 Spring Framework、Spring Boot、Spring MVC 的职责边界和协作方式。
4. 从应用入口追踪 Spring Boot 启动过程，知道各阶段允许哪些扩展。
5. 从网络请求入口追踪 Spring MVC 的完整请求处理链路。
6. 能够设计并实现自定义 Starter、自动配置类、BeanPostProcessor、HandlerInterceptor、HttpMessageConverter 等扩展。
7. 能够定位自动配置未生效、Bean 冲突、循环依赖、代理失效、请求映射异常、参数绑定失败等常见问题。

## 1.5 研究版本基准与版本意识

Spring 是持续演进的开源项目。研究源码时，必须区分 API 契约、框架实现和特定版本的实现细节。

建议采用以下版本研究策略：

| 版本层次 | 研究对象 | 用途 |
|---|---|---|
| 主研究版本 | Spring Framework 7.x + Spring Boot 4.x | 研究现代架构、扩展机制、启动和最新编程模型 |
| 历史对照版本 | Spring Framework 5.2.x | 理解传统 XML 配置、`javax.*` Servlet 体系、非 Boot 应用，以及旧项目中的 Spring 机制 |
| 中间演进版本 | Spring Framework 6.x、7.0.x | 理解 Java 基线、Jakarta EE 命名空间转换以及技术演进 |

重要版本演进事实：

1. Spring Framework 6 开始全面转向 Jakarta EE 9+ 的 `jakarta.*` 命名空间。它不再是简单替换依赖版本就能兼容的升级。
2. Spring Framework 7 是新一代框架，延续 Java 17 基线并对齐新一代 Jakarta EE 规范；研究具体最低 Java 版本和 API 支持时应查对应版本文档。
3. Spring Boot 4 属于新一代 Boot 主版本，涉及依赖、模块和生态兼容性变化；升级时需检查官方迁移指南。

**研究原则：不要把某个版本的源码实现等同于 Spring 的永久设计规则。** 例如，理解 `AbstractApplicationContext#refresh()` 的总体生命周期，比死记某个版本中的每个私有方法调用顺序更重要。

---

# 2. 领域整体认知与发展背景

## 2.1 Spring 体系的整体技术定位

理解 Spring，首先要从一个 Java 应用程序的运行过程出发。一个典型企业级 Java 应用至少需要解决六件事情：

| 应用运行阶段 | 根本问题 | 对应 Spring 能力 |
|---|---|---|
| 程序初始化 | 如何准备运行环境？ | Spring Boot、Environment |
| 对象组织 | 如何创建和组装业务对象？ | IoC、DI |
| 对象增强 | 如何添加事务、日志、监控等功能？ | AOP、BeanPostProcessor |
| 业务执行 | 如何组织业务组件之间的协作？ | ApplicationContext、事件机制 |
| 请求处理 | 如何接收、分发和响应 HTTP 请求？ | Servlet、Spring MVC |
| 运行维护 | 如何测试、监控、关闭和部署应用？ | Spring Test、Actuator、Lifecycle |

Spring 的设计并不是从某个注解开始的，而是从应用程序运行所需要的基础能力开始逐渐抽象的。

## 2.2 Spring 体系的技术分层

```mermaid
flowchart TB
    APP["业务应用层\nController / Service / Repository / Domain"]
    MVC["Spring MVC\n请求分发、参数绑定、响应生成"]
    ECO["Spring Data / Security / Cloud\n数据、安全、分布式等生态能力"]
    CORE["Spring Framework 核心层\nIoC / DI / Bean Lifecycle / AOP / Events / Transactions"]
    BOOT["Spring Boot 应用装配与运行层\nSpringApplication / Auto Configuration / Starters / Web Server / Actuator"]
    JAVA["Java 与基础设施\nJVM / Reflection / Proxy / Servlet / HTTP / Thread / JDBC / Database"]
    APP --> MVC
    APP --> ECO
    MVC --> CORE
    ECO --> CORE
    CORE --> BOOT
    BOOT --> JAVA
```

这是逻辑职责图，不代表所有模块在运行时都严格按照单一的上下层调用关系运行。

需要建立三个重要认知：

1. **Spring Framework 是整个体系的核心基础。** Spring Boot 并没有重新实现一个 IoC 容器，它主要是对 Spring Framework 的能力进行应用层面的组织和装配。
2. **Spring MVC 并不是一个独立运行的 HTTP 服务器。** Spring MVC 主要依赖 Servlet API，由 Tomcat、Jetty 等 Servlet 容器完成底层网络连接和 Servlet 调用。它通过 `DispatcherServlet` 作为请求分发中心。
3. **Spring 的扩展能力是分层的。** 修改 Bean 定义可研究 BeanFactoryPostProcessor；干预 Bean 实例可研究 BeanPostProcessor；增强方法调用可研究 AOP；扩展 HTTP 参数解析可研究 HandlerMethodArgumentResolver；改变 HTTP 返回数据格式可研究 HttpMessageConverter；提供开箱即用配置可研究 Spring Boot AutoConfiguration。

## 2.3 Spring 的发展脉络

| 阶段 | 技术发展 | 主要解决的问题 |
|---|---|---|
| 早期企业 Java | J2EE、EJB、JDBC | 企业系统的事务、组件和数据访问 |
| Spring 早期 | IoC、DI、AOP、XML 配置 | 降低业务对象对容器和基础设施的耦合 |
| Spring 2.x–3.x | 注解配置、Java Config、MVC 等 | 减少配置负担，提升开发效率 |
| Spring 4.x–5.x | Java 8、响应式编程、WebFlux | 适应新的 Java 语言与非阻塞应用模型 |
| Spring Boot 1.x–2.x | 自动配置、Starter、内嵌容器 | 简化应用搭建和部署 |
| Spring Framework 6 / Boot 3 | Jakarta EE、AOT、GraalVM | 现代 Java 与云原生运行环境 |
| Spring Framework 7 / Boot 4 | 新一代 Java 与 Jakarta 生态、模块化和 API 演进 | 现代企业应用及基础设施持续演进 |

### 代表性人物与技术成果

- **Rod Johnson**：Spring 的创始人之一，早期通过《Expert One-on-One J2EE Design and Development》等工作推动了轻量级企业 Java 开发模式。
- **Juergen Hoeller**：Spring 联合创始人及长期核心维护者，持续参与核心框架设计和发布。
- **Phil Webb**：Spring Boot 联合创作者之一，参与推动 Boot 的应用引导、自动配置及工程化体系。

这些人物更适合被作为框架的设计者与工程领导者研究，而不是将 Spring 当作一门有独立学术理论体系的学科。

## 2.4 Spring 的核心设计思想

| 设计思想 | 要解决的问题 | Spring 中的体现 |
|---|---|---|
| 控制反转（IoC） | 谁决定对象的创建和依赖？ | IoC Container |
| 依赖注入（DI） | 对象如何获得协作对象？ | Constructor Injection、Autowired |
| 面向接口编程 | 如何降低实现之间的耦合？ | 接口、依赖抽象 |
| 元数据驱动 | 如何将对象配置变成可处理的数据？ | BeanDefinition、注解、XML |
| 模板方法 | 如何固定算法框架，同时允许局部扩展？ | AbstractApplicationContext、JdbcTemplate |
| 代理与拦截 | 如何在不修改业务代码的情况下增强功能？ | AOP、TransactionInterceptor |
| 策略与适配器 | 如何在统一接口下支持不同实现？ | HandlerMapping、HandlerAdapter |
| 约定优于配置 | 如何减少重复配置？ | Spring Boot AutoConfiguration |

这些思想相互组合，而不是孤立并列。例如：IoC 决定对象由谁管理，DI 决定对象如何获得依赖，AOP 决定如何增强对象行为，Spring Boot 决定如何自动组织这些基础设施。

---

# 3. 顶层知识架构

建议将整个 Spring 专题分为 8 个一级研究模块。

```mermaid
flowchart TB
    M1["M1 Java 运行基础与框架设计\nJVM / Reflection / Annotation / Proxy / Servlet"]
    M2["M2 IoC 核心容器\nBeanFactory / ApplicationContext / DI"]
    M3["M3 Bean 生命周期与扩展\nBeanDefinition / PostProcessor / FactoryBean"]
    M4["M4 AOP 与基础设施\nProxy / Transaction / Event / Resource"]
    M5["M5 Spring MVC\nServlet / DispatcherServlet / Handler"]
    M6["M6 Spring Boot\nSpringApplication / AutoConfiguration"]
    M7["M7 测试、诊断与运行管理\nTest / Metrics / Startup / AOT"]
    M8["M8 Spring 生态与企业级集成\nSecurity / Data / Cloud / Messaging / Integration"]
    M1 --> M2
    M2 --> M3
    M3 --> M4
    M2 --> M5
    M1 --> M5
    M2 --> M6
    M3 --> M6
    M4 --> M7
    M5 --> M7
    M6 --> M7
    M2 --> M8
    M6 --> M8
```

## 3.1 八个模块的研究定位

| 编号 | 一级研究模块 | 核心研究问题 | 优先级 |
|---|---|---|---|
| M1 | Java 运行基础与框架设计 | Spring 依赖哪些 JVM 和 Java 能力？ | 高 |
| M2 | IoC 核心容器 | Spring 如何创建和管理对象？ | 最高 |
| M3 | Bean 生命周期与扩展 | Spring 在何时、通过什么接口允许扩展？ | 最高 |
| M4 | AOP 与基础设施 | 如何实现事务、代理和横切功能？ | 高 |
| M5 | Spring MVC | 一个 HTTP 请求如何到达 Controller 并返回响应？ | 最高 |
| M6 | Spring Boot | 应用如何启动、加载配置和自动装配？ | 最高 |
| M7 | 测试、诊断与运行管理 | 如何验证和定位 Spring 应用的问题？ | 高 |
| M8 | Spring 生态与企业级集成 | Spring 如何对接其他技术？ | 中 |

**核心研究顺序：M1 → M2 → M3 → M4 → M6，同时从 M1 的 Servlet 基础进入 M5。** 不要将 M6 放在最前面，因为如果先学习 Spring Boot 注解和配置，很容易把 Spring 的实际工作机制误认为是 Boot 的自动生成行为。

---

# 4. 一级、二级、三级知识模块详解

## M1：Java 运行基础与 Spring 框架设计

**研究目标：理解 Spring 为什么能够实现动态装配、自动发现和运行时增强。**

### 1.1 Java 对象模型

- 1.1.1 类与对象：Class、Object、实例化、对象引用与内存结构、构造方法与对象初始化。
- 1.1.2 接口与抽象：面向接口编程、多态与动态绑定、组合与继承。
- 1.1.3 Java 泛型：类型擦除、泛型类型信息、ParameterizedType。

研究问题：为什么 Spring 可以在不知道具体实现类的情况下创建并管理对象？

### 1.2 Java 反射机制

- 1.2.1 Class 对象。
- 1.2.2 Constructor、Method、Field。
- 1.2.3 动态方法调用。
- 1.2.4 注解读取与元数据解析。
- 1.2.5 运行时类型判断。

研究问题：`@Autowired`、`@Component` 是如何被 Spring 读取和处理的？

### 1.3 动态代理

- 1.3.1 JDK Dynamic Proxy。
- 1.3.2 CGLIB。
- 1.3.3 InvocationHandler。
- 1.3.4 MethodInterceptor。
- 1.3.5 代理对象与目标对象。
- 1.3.6 代理调用链。

研究问题：为什么一个标注了 `@Transactional` 的方法能够在不显式调用事务管理代码的情况下开启事务？

### 1.4 注解与元数据处理

- 1.4.1 Java Annotation。
- 1.4.2 Runtime Retention。
- 1.4.3 Meta Annotation。
- 1.4.4 注解组合。
- 1.4.5 注解扫描和解析。

研究问题：`@SpringBootApplication` 为什么可以组合多种框架能力？

### 1.5 Servlet 与 HTTP 基础

- 1.5.1 HTTP 请求与响应结构。
- 1.5.2 Servlet 生命周期。
- 1.5.3 ServletRequest、ServletResponse。
- 1.5.4 Filter 与 FilterChain。
- 1.5.5 ServletContext。
- 1.5.6 Servlet 容器及线程处理。
- 1.5.7 Servlet 异步处理。

研究问题：Tomcat 如何把底层网络请求交给 Spring MVC？

**本模块的重要性：** 反射、动态代理、注解、Servlet 是学习 Spring 内部机制的四个关键前置知识。

## M2：Spring IoC 核心容器

**研究目标：深入理解 Spring 最核心的对象管理系统。**

### 2.1 IoC 与 DI 基础

- 2.1.1 Inversion of Control。
- 2.1.2 Dependency Injection。
- 2.1.3 Constructor Injection。
- 2.1.4 Setter Injection。
- 2.1.5 Field Injection。
- 2.1.6 依赖关系与对象图。
- 2.1.7 控制反转与 Service Locator 的区别。

### 2.2 Spring 容器架构

- 2.2.1 BeanFactory。
- 2.2.2 ApplicationContext。
- 2.2.3 ConfigurableApplicationContext。
- 2.2.4 DefaultListableBeanFactory。
- 2.2.5 HierarchicalBeanFactory。
- 2.2.6 ApplicationContext 的事件与资源能力。
- 2.2.7 父子容器机制。

重点源码：

```text
org.springframework.beans.factory.BeanFactory
org.springframework.beans.factory.support.AbstractBeanFactory
org.springframework.beans.factory.support.DefaultListableBeanFactory
org.springframework.context.ApplicationContext
org.springframework.context.support.AbstractApplicationContext
```

### 2.3 BeanDefinition 元数据

- 2.3.1 BeanDefinition 结构。
- 2.3.2 BeanClassName。
- 2.3.3 ConstructorArgumentValues。
- 2.3.4 PropertyValues。
- 2.3.5 Scope。
- 2.3.6 Lazy Initialization。
- 2.3.7 DependsOn。
- 2.3.8 FactoryBean 与 FactoryMethod。
- 2.3.9 BeanDefinition 注册和覆盖。

**BeanDefinition 是 Bean 的定义信息，不是 Bean 实例。** 可以将其理解为对象的创建说明书，Spring 容器先获取和加工定义信息，再根据定义信息创建对象。

### 2.4 Bean 注册方式

- 2.4.1 XML Bean Definition。
- 2.4.2 `@ComponentScan`。
- 2.4.3 `@Component`。
- 2.4.4 `@Configuration`。
- 2.4.5 `@Bean`。
- 2.4.6 `@Import`。
- 2.4.7 ImportSelector。
- 2.4.8 ImportBeanDefinitionRegistrar。
- 2.4.9 编程式 Bean 注册。

研究问题：不同注册方式最终如何转换成 BeanDefinition？

### 2.5 依赖解析与注入

- 2.5.1 `@Autowired`。
- 2.5.2 `@Qualifier`。
- 2.5.3 `@Primary`。
- 2.5.4 `@Resource`。
- 2.5.5 构造器参数解析。
- 2.5.6 集合依赖注入。
- 2.5.7 Optional 与延迟注入。
- 2.5.8 循环依赖。
- 2.5.9 依赖候选对象选择机制。

研究重点：Spring 如何从容器中寻找一个依赖对象，以及在存在多个候选 Bean 时如何决定使用哪个。

### 2.6 Bean Scope

- 2.6.1 Singleton。
- 2.6.2 Prototype。
- 2.6.3 Request。
- 2.6.4 Session。
- 2.6.5 Application。
- 2.6.6 WebSocket。
- 2.6.7 自定义 Scope。
- 2.6.8 Scope 与代理机制。

特别注意：Spring Singleton 是**每个容器、每个 Bean 定义对应一个实例**，不是传统意义上全 JVM 的 ClassLoader 级单例。

### 2.7 容器配置能力

- 2.7.1 PropertySource。
- 2.7.2 Environment。
- 2.7.3 Profile。
- 2.7.4 ResourceLoader。
- 2.7.5 TypeConverter。
- 2.7.6 ConversionService。
- 2.7.7 SpEL。

## M3：Bean 生命周期与框架扩展机制

**研究目标：掌握 Spring 从对象创建到对象增强的完整过程，理解所有重要扩展接口的插入位置。**

### 3.1 Bean 完整生命周期

- 3.1.1 BeanDefinition 注册。
- 3.1.2 BeanFactory 后处理。
- 3.1.3 Bean 实例化。
- 3.1.4 构造器调用。
- 3.1.5 属性填充。
- 3.1.6 依赖注入。
- 3.1.7 Aware 回调。
- 3.1.8 初始化前处理。
- 3.1.9 初始化回调。
- 3.1.10 初始化后处理。
- 3.1.11 AOP 代理包装。
- 3.1.12 Bean 就绪。
- 3.1.13 Bean 销毁。

### 3.2 BeanFactoryPostProcessor

- 3.2.1 接口设计。
- 3.2.2 BeanDefinition 修改。
- 3.2.3 BeanDefinition 注册。
- 3.2.4 BeanFactoryPostProcessor。
- 3.2.5 BeanDefinitionRegistryPostProcessor。
- 3.2.6 执行顺序与排序。

核心研究问题：如何在 Bean 实例化之前，修改容器中的对象定义？

### 3.3 BeanPostProcessor

- 3.3.1 postProcessBeforeInitialization。
- 3.3.2 postProcessAfterInitialization。
- 3.3.3 InstantiationAwareBeanPostProcessor。
- 3.3.4 SmartInstantiationAwareBeanPostProcessor。
- 3.3.5 MergedBeanDefinitionPostProcessor。
- 3.3.6 DestructionAwareBeanPostProcessor。
- 3.3.7 AutoProxyCreator。

核心研究问题：如何在对象创建和初始化阶段，对对象进行干预、注入或包装？

### 3.4 初始化与销毁回调

- 3.4.1 Aware 接口。
- 3.4.2 `@PostConstruct`。
- 3.4.3 InitializingBean。
- 3.4.4 init-method。
- 3.4.5 `@PreDestroy`。
- 3.4.6 DisposableBean。
- 3.4.7 destroy-method。
- 3.4.8 SmartInitializingSingleton。
- 3.4.9 Lifecycle 与 SmartLifecycle。

研究重点是不同回调之间的先后关系及其适用场景。

### 3.5 FactoryBean

- 3.5.1 FactoryBean 接口。
- 3.5.2 getObject()。
- 3.5.3 getObjectType()。
- 3.5.4 isSingleton()。
- 3.5.5 FactoryBean 与普通 Bean 的区别。
- 3.5.6 FactoryBean 与代理对象创建。

研究问题：为什么 Spring 需要通过工厂 Bean 间接创建某些复杂对象？

### 3.6 Spring 扩展点体系

| 扩展接口 | 插入阶段 | 典型用途 |
|---|---|---|
| BeanDefinitionRegistryPostProcessor | Bean 实例创建前 | 动态注册 Bean |
| BeanFactoryPostProcessor | Bean 实例创建前 | 修改 Bean 定义 |
| BeanPostProcessor | Bean 创建与初始化阶段 | 对象增强与包装 |
| InstantiationAwareBeanPostProcessor | 实例化、属性填充过程 | 自定义实例化与注入 |
| ImportSelector | 配置解析阶段 | 动态选择配置 |
| ImportBeanDefinitionRegistrar | 配置注册阶段 | 自定义注册 Bean |
| ApplicationListener | 事件触发阶段 | 监听容器事件 |
| SmartLifecycle | 容器生命周期 | 管理基础设施启动和关闭 |
| Scope | Bean 获取阶段 | 自定义对象作用域 |

这些接口是理解 Spring 扩展能力的核心。要特别区分作用于 Bean 定义的后处理机制与作用于 Bean 实例的后处理机制。

## M4：Spring AOP 与基础设施

**研究目标：理解 Spring 如何在不大量修改业务代码的情况下提供事务、日志、监控和其他公共能力。**

### 4.1 AOP 基础理论

- 4.1.1 Aspect。
- 4.1.2 Join Point。
- 4.1.3 Pointcut。
- 4.1.4 Advice。
- 4.1.5 Advisor。
- 4.1.6 Introduction。
- 4.1.7 Weaving。

### 4.2 Spring AOP 实现

- 4.2.1 JDK Dynamic Proxy。
- 4.2.2 CGLIB Proxy。
- 4.2.3 ProxyFactory。
- 4.2.4 AdvisorChainFactory。
- 4.2.5 MethodInterceptor。
- 4.2.6 ReflectiveMethodInvocation。
- 4.2.7 自动代理创建器。
- 4.2.8 代理与真实对象的关系。

### 4.3 AOP 典型应用

- 日志记录。
- 权限检查。
- 方法执行监控。
- 事务管理。
- 缓存。
- 审计记录。
- 性能统计。

### 4.4 Spring 事务管理

- 4.4.1 PlatformTransactionManager。
- 4.4.2 TransactionDefinition。
- 4.4.3 TransactionStatus。
- 4.4.4 TransactionInterceptor。
- 4.4.5 `@Transactional`。
- 4.4.6 事务传播行为。
- 4.4.7 隔离级别。
- 4.4.8 回滚机制。
- 4.4.9 多事务管理器。
- 4.4.10 编程式事务与声明式事务。

### 4.5 事件机制

- 4.5.1 ApplicationEvent。
- 4.5.2 ApplicationEventPublisher。
- 4.5.3 ApplicationListener。
- 4.5.4 `@EventListener`。
- 4.5.5 ApplicationEventMulticaster。
- 4.5.6 事件异步处理。
- 4.5.7 父子容器事件传播。

### 4.6 其他基础设施

- Resource 与 ResourceLoader。
- 国际化 MessageSource。
- ConversionService。
- Validation。
- TaskExecutor。
- TaskScheduler。
- Cache Abstraction。
- JDBC Template。

## M5：Spring MVC 请求处理体系

**研究目标：完整掌握从 HTTP 请求进入 Web 容器，到 Controller 执行，再到 HTTP 响应生成的整个过程。**

### 5.1 Servlet Web 架构

- 5.1.1 HTTP 请求模型。
- 5.1.2 Servlet Container。
- 5.1.3 Tomcat Connector。
- 5.1.4 Servlet 生命周期。
- 5.1.5 Filter 与 FilterChain。
- 5.1.6 Servlet 映射。
- 5.1.7 DispatcherServlet 注册。
- 5.1.8 WebApplicationContext。
- 5.1.9 Root Context 与 Servlet Context。

### 5.2 DispatcherServlet 核心

- 5.2.1 Front Controller 设计模式。
- 5.2.2 DispatcherServlet 初始化。
- 5.2.3 initStrategies。
- 5.2.4 doService。
- 5.2.5 doDispatch。
- 5.2.6 请求预处理。
- 5.2.7 处理器查找。
- 5.2.8 执行链管理。
- 5.2.9 结果处理。

核心源码：

```text
org.springframework.web.servlet.DispatcherServlet
HttpServletBean
FrameworkServlet
DispatcherServlet#doService
DispatcherServlet#doDispatch
```

### 5.3 HandlerMapping

- 5.3.1 HandlerMapping 接口。
- 5.3.2 RequestMappingHandlerMapping。
- 5.3.3 SimpleUrlHandlerMapping。
- 5.3.4 RequestMappingInfo。
- 5.3.5 HandlerMethod。
- 5.3.6 URL 映射。
- 5.3.7 HTTP Method 匹配。
- 5.3.8 参数和请求头条件匹配。
- 5.3.9 路径匹配优先级。
- 5.3.10 HandlerExecutionChain。

研究重点：`@RequestMapping` 是在什么时候被扫描和注册的？请求到来时又是如何匹配 Controller 方法的？

### 5.4 HandlerAdapter

- 5.4.1 HandlerAdapter 接口。
- 5.4.2 RequestMappingHandlerAdapter。
- 5.4.3 HandlerMethod 调用。
- 5.4.4 InvocableHandlerMethod。
- 5.4.5 ServletInvocableHandlerMethod。
- 5.4.6 WebDataBinderFactory。
- 5.4.7 Controller 方法执行。

研究重点：为什么 DispatcherServlet 不直接调用 Controller，而是通过 HandlerAdapter？

### 5.5 参数解析与数据绑定

- 5.5.1 HandlerMethodArgumentResolver。
- 5.5.2 RequestParamMethodArgumentResolver。
- 5.5.3 PathVariableMethodArgumentResolver。
- 5.5.4 RequestResponseBodyMethodProcessor。
- 5.5.5 ModelAttributeMethodProcessor。
- 5.5.6 ServletRequestMethodArgumentResolver。
- 5.5.7 WebDataBinder。
- 5.5.8 ConversionService。
- 5.5.9 Formatter。
- 5.5.10 Validator。

必须弄懂：

- `@RequestParam` 如何解析参数？
- `@PathVariable` 如何提取路径参数？
- `@RequestBody` 如何把 JSON 转成 Java 对象？
- 参数类型转换在哪里发生？
- 参数校验在哪里执行？
- 参数解析失败如何处理？

### 5.6 Controller 返回值处理

- 5.6.1 HandlerMethodReturnValueHandler。
- 5.6.2 ModelAndView。
- 5.6.3 `@ResponseBody`。
- 5.6.4 `@RestController`。
- 5.6.5 ResponseEntity。
- 5.6.6 ViewResolver。
- 5.6.7 View。
- 5.6.8 HttpMessageConverter。
- 5.6.9 ContentNegotiationManager。
- 5.6.10 JSON 序列化。

### 5.7 拦截器和异常处理

- 5.7.1 HandlerInterceptor。
- 5.7.2 preHandle。
- 5.7.3 postHandle。
- 5.7.4 afterCompletion。
- 5.7.5 HandlerExceptionResolver。
- 5.7.6 `@ExceptionHandler`。
- 5.7.7 `@ControllerAdvice`。
- 5.7.8 ResponseStatusException。
- 5.7.9 ProblemDetail。

### 5.8 高级请求处理

- 5.8.1 MultipartResolver。
- 5.8.2 文件上传。
- 5.8.3 异步请求。
- 5.8.4 Callable。
- 5.8.5 DeferredResult。
- 5.8.6 StreamingResponseBody。
- 5.8.7 SSE。
- 5.8.8 WebSocket。

## M6：Spring Boot 启动与自动配置

**研究目标：理解 Spring Boot 是如何从 main 方法启动应用、构建 Spring 容器、自动装配组件并运行 Web 服务的。**

### 6.1 Spring Boot 定位

- 6.1.1 Spring Framework 与 Spring Boot 的关系。
- 6.1.2 约定优于配置。
- 6.1.3 自动配置。
- 6.1.4 Starter。
- 6.1.5 内嵌 Web Server。
- 6.1.6 可执行 JAR。
- 6.1.7 应用部署模式。

### 6.2 SpringApplication 启动流程

- 6.2.1 SpringApplication。
- 6.2.2 构造阶段与初始化。
- 6.2.3 WebApplicationType。
- 6.2.4 SpringApplicationRunListener。
- 6.2.5 ApplicationStartingEvent。
- 6.2.6 Environment 准备。
- 6.2.7 ApplicationContext 创建。
- 6.2.8 ApplicationContextInitializer。
- 6.2.9 BeanDefinition 加载。
- 6.2.10 ApplicationContext.refresh()。
- 6.2.11 Embedded Web Server 启动。
- 6.2.12 ApplicationStartedEvent。
- 6.2.13 ApplicationRunner。
- 6.2.14 CommandLineRunner。
- 6.2.15 ApplicationReadyEvent。

### 6.3 Spring Boot 配置体系

- 6.3.1 application.properties。
- 6.3.2 application.yaml。
- 6.3.3 Environment。
- 6.3.4 PropertySource。
- 6.3.5 ConfigData。
- 6.3.6 `@ConfigurationProperties`。
- 6.3.7 `@Value`。
- 6.3.8 `@Profile`。
- 6.3.9 外部化配置。
- 6.3.10 配置优先级。

### 6.4 自动配置机制

- 6.4.1 `@SpringBootApplication`。
- 6.4.2 `@EnableAutoConfiguration`。
- 6.4.3 AutoConfigurationImportSelector。
- 6.4.4 `@AutoConfiguration`。
- 6.4.5 `@Conditional`。
- 6.4.6 `@ConditionalOnClass`。
- 6.4.7 `@ConditionalOnMissingBean`。
- 6.4.8 `@ConditionalOnProperty`。
- 6.4.9 AutoConfiguration.imports。
- 6.4.10 自动配置排序。
- 6.4.11 用户配置与默认配置的关系。
- 6.4.12 Condition Evaluation Report。

### 6.5 Starter 扩展机制

- 6.5.1 Starter 依赖设计。
- 6.5.2 AutoConfiguration 模块。
- 6.5.3 依赖传递。
- 6.5.4 默认 Bean 注册。
- 6.5.5 条件装配。
- 6.5.6 配置属性绑定。
- 6.5.7 自定义 Starter。
- 6.5.8 Starter 测试。

### 6.6 Web Server 自动配置

- 6.6.1 ServletWebServerApplicationContext。
- 6.6.2 Tomcat AutoConfiguration。
- 6.6.3 Jetty 集成。
- 6.6.4 ServletContextInitializer。
- 6.6.5 DispatcherServlet 注册。
- 6.6.6 Servlet Filter 注册。
- 6.6.7 WebMvcAutoConfiguration。
- 6.6.8 服务器参数配置。

### 6.7 Boot 高级运行机制

- 6.7.1 Application Events。
- 6.7.2 FailureAnalyzer。
- 6.7.3 StartupStep。
- 6.7.4 ApplicationStartup。
- 6.7.5 Spring Boot AOT。
- 6.7.6 Runtime Hints。
- 6.7.7 Native Image。
- 6.7.8 Graceful Shutdown。

Spring Boot 的自动配置不是简单的组件扫描，而是通过候选配置发现、条件判断及 Bean 注册形成的一套机制。自定义自动配置应研究 `AutoConfiguration.imports`、`@AutoConfiguration` 与条件注解。

## M7：测试、诊断、性能与运行管理

**研究目标：从能够理解 Spring，进一步发展为能够诊断、验证和优化 Spring 应用。**

### 7.1 Spring Test

- TestContext Framework。
- `@ContextConfiguration`。
- `@SpringBootTest`。
- `@WebMvcTest`。
- `@DataJpaTest`。
- Mock Bean 测试注解及各版本的替代方案。
- TestExecutionListener。
- 测试上下文缓存。

### 7.2 Spring MVC 测试

- MockMvc。
- MockHttpServletRequest。
- MockHttpServletResponse。
- Controller 单元测试。
- 接口集成测试。
- Filter / Interceptor 测试。
- 异常响应测试。
- WebTestClient / RestTestClient。

### 7.3 启动诊断

- Bean 加载时间。
- ApplicationStartup。
- StartupStep。
- Condition Evaluation Report。
- BeanDefinition 查看。
- 循环依赖诊断。
- 应用启动失败分析。

### 7.4 运行性能

- JVM 性能分析。
- 容器启动优化。
- 反射与动态代理开销。
- Bean 创建耗时。
- 懒加载与预实例化。
- 线程池管理。
- HTTP 请求链路耗时。

### 7.5 生产环境管理

- Spring Boot Actuator。
- Health。
- Metrics。
- Logging。
- Observation。
- Micrometer。
- Graceful Shutdown。
- Readiness / Liveness。

## M8：Spring 生态与企业级集成

**研究目标：理解 Spring 如何把核心容器能力扩展为完整的企业级应用开发生态。**

### 8.1 数据访问体系

- Spring JDBC。
- JdbcTemplate。
- Spring ORM。
- Spring Data。
- JPA / Hibernate 集成。

### 8.2 安全体系

- Spring Security。
- Servlet Filter Security Chain。
- Authentication。
- Authorization。
- Method Security。

### 8.3 分布式与云原生

- Spring Cloud。
- 服务注册与发现。
- 配置中心。
- Gateway。
- OpenFeign。
- Circuit Breaker。

### 8.4 消息与事件集成

- Spring JMS。
- Spring AMQP。
- Spring for Apache Kafka。
- MessageChannel。
- Integration Patterns。

### 8.5 其他生态项目

- Spring Session。
- Spring Batch。
- Spring Integration。
- Spring WebSocket。
- Spring GraphQL。
- Spring Modulith。
- Spring AI。

这里不要求把所有生态项目深入到源码级别，而是先理解它们如何利用 Spring 的 Bean 注册、自动配置、事件机制、AOP 和基础设施抽象。

---

# 5. 核心概念、理论和原理

## 5.1 Spring 的核心概念关系

| 核心概念 | 概念性质 | 核心含义 | 解决的问题 |
|---|---|---|---|
| IoC | 设计原则 | 控制权从对象转移给容器 | 对象创建与控制耦合 |
| DI | 实现模式 | 由容器提供依赖 | 对象依赖组织 |
| Bean | 框架概念 | 被 Spring 管理的对象 | 组件管理 |
| BeanDefinition | 元数据模型 | 描述 Bean 如何创建 | 配置与实例分离 |
| BeanFactory | 容器接口 | Bean 创建和获取 | 对象管理 |
| ApplicationContext | 容器接口 | 扩展 BeanFactory 的应用级容器 | 应用基础设施管理 |
| BeanPostProcessor | 扩展机制 | 干预 Bean 创建与初始化 | 动态增强 |
| AOP | 编程范式 | 将横切逻辑独立出来 | 公共逻辑重复 |
| Proxy | 实现机制 | 通过代理拦截目标调用 | 方法行为增强 |
| AutoConfiguration | Boot 机制 | 根据条件自动提供配置 | 减少人工装配 |
| DispatcherServlet | MVC 核心组件 | 统一分发请求 | Web 请求组织 |
| HandlerMapping | 策略接口 | 从请求定位处理器 | 路由匹配 |
| HandlerAdapter | 适配接口 | 统一调用不同类型处理器 | 调用过程解耦 |
| HttpMessageConverter | 转换策略 | HTTP Body 与 Java 对象互转 | 数据格式转换 |

## 5.2 最值得深入理解的五个原理

### 原理一：IoC 是整个 Spring 的核心

传统对象创建：

```java
UserService service = new UserService(
    new UserDao()
);
```

Spring 容器管理：

```java
ApplicationContext context = ...;
UserService service = context.getBean(UserService.class);
```

二者的关键区别不是代码行数，而是控制权。传统方式中，业务对象或应用代码直接承担依赖创建责任；Spring 将创建、组装与生命周期管理交给容器。

```mermaid
flowchart TD
    A[配置元数据] --> B[BeanDefinition]
    B --> C[Spring Container]
    C --> D[Object Creation]
    D --> E[Dependency Injection]
    E --> F[Managed Bean]
```

### 原理二：Spring 将对象定义与对象实例分离

```mermaid
flowchart TD
    A[BeanDefinition] --> B[BeanFactory]
    B --> C[Bean Instance]
    A --- A1[Class]
    A --- A2[Scope]
    A --- A3[Constructor Arguments]
    A --- A4[Property Values]
    A --- A5[Init Method]
    A --- A6[Destroy Method]
```

一个 BeanDefinition 可以看成一个对象实例的创建配方；Singleton 情况下，容器一般将对应对象缓存起来。这个设计让 Spring 能够在真正创建对象之前，检查、修改和处理对象定义，由此产生 BeanFactoryPostProcessor 等重要扩展能力。

### 原理三：Spring 的生命周期是一组有序的扩展插槽

```mermaid
flowchart TD
    A[BeanDefinition] --> B[FactoryPostProcessor]
    B --> C[Bean Instance]
    C --> D[Dependency Injection]
    D --> E[Aware]
    E --> F[BeanPostProcessor Before]
    F --> G[Initialization]
    G --> H[BeanPostProcessor After]
    H --> I[AOP Proxy 包装]
    I --> J[Bean 就绪]
```

Spring 的依赖注入本身就大量利用 BeanPostProcessor 扩展实现；AOP 也会在对象创建过程中通过自动代理创建机制包装目标对象。

### 原理四：AOP 是代理模式与拦截器链的组合

以事务为例：

```text
Controller
    |
    v
Service Proxy
    |
    v
Transaction Interceptor
    |
    v
Transaction Manager
    |
    v
Target Service
    |
    v
Database
```

真正执行业务代码之前，代理先执行事务拦截逻辑；业务执行完成后，再根据结果提交或回滚事务。

必须掌握的限制：**默认代理模式下，同一个对象内部通过 `this` 调用另一个 `@Transactional` 方法，不会经过代理，因此不会触发预期的事务拦截。**

### 原理五：Spring MVC 是前端控制器与委托策略的组合

```text
DispatcherServlet
      |
      ├── HandlerMapping
      ├── HandlerAdapter
      ├── HandlerExceptionResolver
      ├── ViewResolver
      ├── MultipartResolver
      └── LocaleResolver
```

DispatcherServlet 不需要知道每一种 Controller 如何被调用。业务开发者和框架开发者可以通过实现标准接口，增加或替换某一部分功能。

---

# 6. 知识模块之间的逻辑关系

如果只按照目录逐项学习，很容易出现知道很多 Spring 类和注解，却无法解释它们为什么存在、如何配合的问题。因此，需要建立六条逻辑主线。

## 6.1 主线一：Java 基础能力 → Spring IoC → Bean 管理

这条主线回答：**Spring 如何从普通 Java 类构建完整的应用对象体系？**

```mermaid
flowchart TD
    A[Java 类与对象] --> B[反射机制]
    A --> C[接口与多态]
    B --> D[注解与元数据解析]
    C --> E[依赖抽象]
    D --> F[BeanDefinition]
    E --> F
    F --> G[BeanFactory]
    G --> H[Bean 实例化]
    H --> I[依赖注入]
    I --> J[生命周期管理]
    J --> K[ApplicationContext]
    K --> L[可运行的应用对象图]
```

逻辑解释：

1. Java 提供对象、类、构造器、接口等基础能力。
2. 反射让框架能够在运行时读取类的结构。
3. 注解与 XML 等配置描述对象之间的依赖关系。
4. Spring 把这些描述转化为 BeanDefinition。
5. BeanFactory 根据定义创建对象并注入依赖。
6. ApplicationContext 提供更完整的应用级容器能力。

最终结果：业务对象不再需要自行负责复杂的对象装配。

## 6.2 主线二：Bean 生命周期 → 扩展点 → AOP

这条主线回答：**Spring 如何在对象创建过程中允许开发者加入自己的逻辑？**

```mermaid
flowchart TD
    A[BeanDefinition] --> B[BeanFactoryPostProcessor]
    B --> C[Bean 实例化]
    C --> D[依赖注入]
    D --> E[Aware 回调]
    E --> F[BeanPostProcessor Before]
    F --> G[初始化回调]
    G --> H[BeanPostProcessor After]
    H --> I[代理对象包装]
    I --> J[Bean 就绪]
```

| 扩展机制 | 操作对象 | 时间位置 |
|---|---|---|
| BeanDefinitionRegistryPostProcessor | BeanDefinition 注册表 | Bean 创建之前 |
| BeanFactoryPostProcessor | Bean 定义 | 普通 Bean 实例化之前 |
| BeanPostProcessor | Bean 实例 | 实例化前后及初始化阶段 |
| AOP | 对象方法调用 | 方法被调用时 |

需要注意，AOP 代理本身通常通过 BeanPostProcessor 所参与的对象创建过程生成，而不是所有 AOP 逻辑都在 Bean 初始化完成后才开始。

## 6.3 主线三：SpringApplication → ApplicationContext → 自动配置 → 应用运行

这条主线回答：**Spring Boot 为什么执行一个 main 方法，就能够启动一个完整的 Web 应用？**

```mermaid
flowchart TD
    A[main 方法] --> B[SpringApplication.run]
    B --> C[初始化监听器与启动配置]
    C --> D[准备 Environment]
    D --> E[创建 ApplicationContext]
    E --> F[加载配置源与 BeanDefinition]
    F --> G[ApplicationContext.refresh]
    G --> H[解析配置类与条件装配]
    H --> I[注册 BeanPostProcessor]
    I --> J[创建与初始化 Bean]
    J --> K[Web Server 启动]
    K --> L[ApplicationStartedEvent]
    L --> M[ApplicationRunner / CommandLineRunner]
    M --> N[ApplicationReadyEvent]
    N --> O[Ready to Accept Traffic]
```

这只是宏观执行图。真实实现中，Servlet Web Server 的创建和启动嵌入在 WebApplicationContext 的刷新与生命周期处理中，并不是简单的单独步骤。

| 对象 | 主要职责 |
|---|---|
| SpringApplication | 组织整个启动过程 |
| Environment | 管理配置和环境属性 |
| ApplicationContext | 管理应用 Bean |
| ApplicationContextInitializer | 初始化容器 |
| SpringApplicationRunListener | 监听启动过程 |
| BeanFactoryPostProcessor | 加工 Bean 定义 |
| BeanPostProcessor | 增强 Bean |
| ApplicationRunner | 在应用启动阶段执行自定义任务 |

启动事件顺序需要以目标 Boot 版本官方文档为准。一般来说，`ApplicationStartedEvent` 发生在 Context Refresh 之后、Runner 执行之前；`ApplicationReadyEvent` 则在 Runner 执行之后发布。

### 启动流程的三层结构

**第一层：Boot 引导层**

```text
org.springframework.boot.SpringApplication

SpringApplication#run
SpringApplication#prepareEnvironment
SpringApplication#createApplicationContext
SpringApplication#prepareContext
SpringApplication#refreshContext
```

**第二层：Spring 容器刷新层**

```text
org.springframework.context.support.AbstractApplicationContext

AbstractApplicationContext#refresh
AbstractApplicationContext#prepareBeanFactory
AbstractApplicationContext#invokeBeanFactoryPostProcessors
AbstractApplicationContext#registerBeanPostProcessors
AbstractApplicationContext#finishBeanFactoryInitialization
AbstractApplicationContext#finishRefresh
```

**第三层：Bean 创建层**

```text
org.springframework.beans.factory.support

AbstractBeanFactory#doGetBean
AbstractAutowireCapableBeanFactory#doCreateBean
AbstractAutowireCapableBeanFactory#createBeanInstance
AbstractAutowireCapableBeanFactory#populateBean
AbstractAutowireCapableBeanFactory#initializeBean
```

三个层次之间的关系：`SpringApplication` 负责启动应用，`ApplicationContext.refresh()` 负责刷新容器，`doCreateBean()` 负责实际创建 Bean。

## 6.4 主线四：HTTP → Servlet → Spring MVC → Controller

这条主线回答：**一个网络 HTTP 请求，究竟是如何进入 Controller 的？**

Tomcat 不会把底层 TCP 数据直接交给 DispatcherServlet。完整链路是：

```text
浏览器 / 客户端
      |
      v
TCP / HTTP 网络通信
      |
      v
Tomcat Connector
      |
      v
HTTP 请求解析与 Servlet 容器处理
      |
      v
Servlet Filter Chain
      |
      v
DispatcherServlet
      |
      v
Spring MVC 请求分发
      |
      v
Controller
```

Tomcat 负责底层连接接入、HTTP 协议处理及 Servlet 调用。Spring MVC 在 Servlet 规范提供的接口上构建自己的请求处理模型。

### DispatcherServlet 内部核心执行流程

```mermaid
flowchart TD
    A[HTTP 请求到达 DispatcherServlet] --> B[doService]
    B --> C[doDispatch]
    C --> D[请求预处理]
    D --> E[getHandler]
    E --> F{找到 Handler？}
    F -->|否| G[无处理器 / 404]
    F -->|是| H[HandlerExecutionChain]
    H --> I[Interceptor preHandle]
    I --> J{允许继续？}
    J -->|否| K[结束当前处理链]
    J -->|是| L[getHandlerAdapter]
    L --> M[RequestMappingHandlerAdapter]
    M --> N[参数解析]
    N --> O[数据绑定与校验]
    O --> P[反射调用 Controller]
    P --> Q[ReturnValueHandler]
    Q --> R{返回类型}
    R -->|对象 / ResponseEntity| S[HttpMessageConverter]
    R -->|ModelAndView / View| T[ViewResolver]
    S --> U[HTTP Response]
    T --> U
    P -.异常.-> V[HandlerExceptionResolver]
    V --> U
    U --> W[Interceptor afterCompletion]
```

这是正常同步请求的简化图。真实执行中还包括 `postHandle`、异常恢复、异步请求再分派以及视图渲染等处理阶段。

| 执行位置 | 核心组件 | 具体职责 |
|---|---|---|
| Web 容器入口 | Filter | 在 Servlet 调用前后执行过滤逻辑 |
| MVC 入口 | DispatcherServlet | 统一调度请求 |
| 路由查找 | HandlerMapping | 找到合适的 Controller 方法 |
| 请求拦截 | HandlerInterceptor | 在 Handler 执行前后执行逻辑 |
| Handler 调用 | HandlerAdapter | 负责实际调用 Handler |
| 参数准备 | HandlerMethodArgumentResolver | 解析 Controller 参数 |
| 数据绑定 | WebDataBinder | 类型转换、属性绑定和校验 |
| 返回值处理 | HandlerMethodReturnValueHandler | 决定如何处理 Controller 返回值 |
| 消息转换 | HttpMessageConverter | Java 对象与 HTTP Body 互转 |
| 异常处理 | HandlerExceptionResolver | 处理请求执行中的异常 |
| 视图解析 | ViewResolver | 将视图名称解析成具体 View |

### 请求处理中的关键细节

1. **HandlerMapping 并不是每次请求都扫描 Controller 类。** 一般情况下，Spring MVC 在启动阶段扫描并注册映射信息。请求到来后，HandlerMapping 根据已经建立的映射信息进行匹配。涉及 `RequestMappingHandlerMapping`、`RequestMappingInfo`、`HandlerMethod`、内部映射注册表等。
2. **HandlerAdapter 不只是一个普通转发器。** 对于注解式 Controller，它还负责方法参数解析、方法调用、返回值处理等一系列工作。
3. **`@RequestBody` 和 `@ResponseBody` 是两条不同的数据处理路径。**

请求体反序列化：

```text
@RequestBody
    |
    v
HTTP Request Body
    |
    v
HttpMessageConverter
    |
    v
Java Object
```

响应体序列化：

```text
Java Object
    |
    v
HttpMessageConverter
    |
    v
HTTP Response Body
```

`@ResponseBody` 和 `ResponseEntity` 都可以走 HttpMessageConverter。对于普通视图返回，则是 ViewResolver 和 View 的路径。

## 6.5 主线五：Filter、Interceptor、AOP 的横向关系

这三个机制都具有拦截和增强能力，但作用域不同：

| 机制 | 作用范围 | 典型用途 |
|---|---|---|
| Servlet Filter | Servlet 请求链 | 认证、跨域、字符编码 |
| HandlerInterceptor | Spring MVC Handler 执行链 | 请求前后处理 |
| Spring AOP | Spring 管理对象的方法调用 | 事务、业务监控、日志 |

一次请求中可以有三层拦截：

```text
HTTP Request
    |
    v
Filter（Servlet 容器级别）
    |
    v
DispatcherServlet
    |
    v
HandlerInterceptor（Spring MVC 级别）
    |
    v
Controller
    |
    v
Service Proxy / AOP（Bean 方法调用级别）
    |
    v
Target Service
```

例如，一个登录认证请求可以首先经过 Filter，接着通过 MVC 的 Interceptor，再调用通过 AOP 代理增强的业务 Service。Spring Security 的传统 Servlet 集成通常位于过滤器链层，而不是普通 HandlerInterceptor 的同一层。

## 6.6 主线六：基础容器 → Boot 自动配置 → Starter 扩展

这条主线回答：**如何把自己编写的 Spring 组件变成其他项目可以直接使用的框架能力？**

```mermaid
flowchart TD
    A[编写基础组件] --> B[定义 Bean 注册方式]
    B --> C[编写 Configuration]
    C --> D[配置 Conditional 条件]
    D --> E[封装 AutoConfiguration]
    E --> F[声明 AutoConfiguration.imports]
    F --> G[封装 Starter 依赖]
    G --> H[其他应用引入 Starter]
    H --> I[Spring Boot 自动发现配置]
    I --> J[条件判断]
    J --> K[注册默认 Bean]
    K --> L[应用使用组件]
```

例如，公司内部有一个统一的支付服务客户端。通过 Starter 可以封装 API 地址、超时时间、认证配置、统一日志监控及异常处理，业务项目只需添加依赖并按需修改配置。

---

# 7. 经典案例及其理论价值

## 案例一：IoC 容器管理支付服务

**业务背景：** 一个支付应用可能同时支持多种支付通道。

没有容器时：

```java
public class PaymentService {
    private PaymentClient client = new AliPaymentClient();
}
```

改成依赖抽象：

```java
public interface PaymentClient {
    void pay();
}

public class AliPaymentClient implements PaymentClient {
    public void pay() {
        System.out.println("Ali Pay");
    }
}

public class PaymentService {
    private final PaymentClient client;

    public PaymentService(PaymentClient client) {
        this.client = client;
    }
}
```

由 Spring 负责选择实现：

```java
@Configuration
public class PaymentConfig {

    @Bean
    public PaymentClient paymentClient() {
        return new AliPaymentClient();
    }

    @Bean
    public PaymentService paymentService(PaymentClient paymentClient) {
        return new PaymentService(paymentClient);
    }
}
```

- **解决的问题：** 业务类与具体组件实现之间的耦合。
- **理论价值：** IoC、DI、依赖倒置原则。
- **可迁移经验：** 业务功能依赖接口，具体实现通过配置注入。
- **局限：** 如果组件选择规则、生命周期和依赖关系极为复杂，需要容器提供的额外管理机制。

## 案例二：Spring 事务代理

```java
@Service
public class OrderService {

    @Transactional
    public void pay() {
        updateOrder();
        updateBalance();
    }
}
```

理论上，希望两个操作要么全部成功，要么全部回滚。Spring 通过事务代理和 TransactionInterceptor，将事务管理逻辑与业务逻辑分离。

以下代码存在默认代理模式下的自调用问题：

```java
@Service
public class OrderService {

    public void submit() {
        this.pay();
    }

    @Transactional
    public void pay() {
        // 业务操作
    }
}
```

因为 `this.pay()` 没有经过外部代理调用，所以不会触发该方法的事务增强。

- **解决的问题：** 事务管理与业务代码分离。
- **理论价值：** 代理模式、AOP、声明式事务。
- **可迁移经验：** 理解代理边界比单纯记住 `@Transactional` 更重要。
- **局限：** 代理模式有自调用、不可代理方法等边界条件，需要正确设计调用结构。

## 案例三：Spring MVC REST 请求

客户端请求：

```http
POST /api/orders/1001/pay
Content-Type: application/json
```

请求体：

```json
{
  "amount": 100
}
```

Controller：

```java
@RestController
@RequestMapping("/api/orders")
public class OrderController {

    @PostMapping("/{id}/pay")
    public ResponseEntity<String> pay(
            @PathVariable Long id,
            @RequestBody PayRequest request) {
        return ResponseEntity.ok("success");
    }
}
```

需要追踪：

1. DispatcherServlet 如何取得 Handler。
2. HandlerMapping 如何匹配 URL 和 HTTP Method。
3. PathVariable 如何解析。
4. RequestBody 如何解析 JSON。
5. Controller 如何被调用。
6. ResponseEntity 如何被识别。
7. HttpMessageConverter 如何产生响应。
8. 请求执行异常如何转交异常解析器。

- **解决的问题：** 将 HTTP 处理流程与业务方法解耦。
- **理论价值：** Front Controller、Strategy、Adapter、数据绑定和消息转换。
- **局限：** 如果不理解 HTTP、Servlet、线程和异步处理，容易把整个请求过程误认为只是一次 Controller 方法调用。

## 案例四：自定义 Spring Boot Starter

**业务背景：** 设计一个公司内部通用的请求追踪组件，希望其他项目只需引入一个依赖，就能自动获得 TraceId 生成、请求日志、用户身份上下文、请求耗时统计和配置参数绑定。

项目拆分：

```text
company-tracing-core
          |
          v
company-tracing-autoconfigure
          |
          v
company-tracing-spring-boot-starter
```

核心配置示意：

```java
@AutoConfiguration
@ConditionalOnClass(TraceService.class)
public class TraceAutoConfiguration {

    @Bean
    @ConditionalOnMissingBean
    public TraceService traceService() {
        return new DefaultTraceService();
    }
}
```

通过资源文件声明自动配置：

```text
META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports
```

- **解决的问题：** 企业内部基础组件的统一接入、配置与复用。
- **理论价值：** 元数据驱动、条件装配、模块化设计、约定优于配置。
- **局限：** 自动配置条件、配置优先级和 Bean 冲突可能导致组件意外不生效，需要提供清晰的诊断能力。

## 案例五：BeanPostProcessor 自定义对象增强

假设希望对系统中符合条件的 Service 自动记录方法执行时间，可以通过 BeanPostProcessor 参与对象初始化，按需返回代理对象。

研究重点：

- BeanPostProcessor 如何被注册？
- 哪个阶段可以替换 Bean？
- 返回代理对象后，容器中实际保存的是什么？
- 代理对象中的方法如何调用目标对象？
- 如何避免重复代理？
- 如何处理依赖对象的初始化顺序？

核心价值：通过这个案例，理解 Spring 本身也在大量使用自己提供的扩展能力。

## 7.1 案例与理论映射

| 案例 | 核心机制 | 应理解的设计思想 |
|---|---|---|
| 支付组件装配 | IoC、DI | 控制反转、依赖倒置 |
| 事务管理 | AOP、Proxy | 横切关注点分离 |
| REST 请求 | MVC | 前端控制器、策略和适配器 |
| 自定义 Starter | AutoConfiguration | 条件装配、模块化 |
| 自定义 Bean 增强 | BeanPostProcessor | 生命周期扩展 |

---

# 8. 权威书籍、论文、课程与资料

本专题的资料体系建议以**官方文档 + 官方源码 + 权威技术书籍 + 可运行实验**为核心。

由于 Spring 属于工程软件框架，权威研究材料主要集中在框架设计文档、源码、API 契约、工程案例与技术出版物中。不必为了凑资料数量而收集不相关的学术论文。

## 8.1 官方技术文档与源码

| 资料 | 适合模块 | 研究重点 | 链接 |
|---|---|---|---|
| Spring Framework Reference Documentation | M2、M3、M4、M5 | 核心容器、扩展点、AOP、事务、Spring MVC | <https://docs.spring.io/spring-framework/reference/> |
| Spring Boot Reference Documentation | M6、M7 | SpringApplication、外部配置、自动配置、Starter、Web Server、测试 | <https://docs.spring.io/spring-boot/reference/> |
| Spring Framework GitHub | M2、M3、M4、M5 | 按固定版本标签追踪核心源码 | <https://github.com/spring-projects/spring-framework> |
| Spring Boot GitHub | M6、M7 | 启动、自动配置、内嵌服务器、条件装配 | <https://github.com/spring-projects/spring-boot> |
| Jakarta Servlet Specification | M1、M5 | Servlet、Filter、ServletContext、异步请求、容器职责 | <https://jakarta.ee/specifications/servlet/> |
| Spring Framework 项目发布信息 | 版本研究 | 发布版本与生命周期 | <https://github.com/spring-projects/spring-framework/releases> |
| Spring Boot 项目发布信息 | 版本研究 | 发布版本与迁移信息 | <https://github.com/spring-projects/spring-boot/releases> |

**资料使用原则：** 研究重要机制时，先查 Reference Documentation，再查接口定义和实现源码，最后通过测试代码验证。源码阅读必须固定版本 tag，不要用 main 分支推断旧版本实现。

例如研究 `@RequestBody`：

```text
@RequestBody
    ↓
RequestResponseBodyMethodProcessor
    ↓
AbstractMessageConverterMethodArgumentResolver
    ↓
HttpMessageConverter
    ↓
具体 JSON Converter
```

## 8.2 经典书籍

| 书籍 | 作者 | 研究重点 | 推荐阶段 |
|---|---|---|---|
| Expert One-on-One J2EE Design and Development | Rod Johnson | Spring 的设计背景及早期企业 Java 问题 | 进阶 |
| Pro Spring 6 | Iuliana Cosmina 等 | 核心容器、生命周期、AOP、MVC | 核心 |
| Spring in Action, Sixth Edition | Craig Walls | Spring 开发实践与整体应用 | 基础 |
| Design Patterns | Erich Gamma、Richard Helm、Ralph Johnson、John Vlissides（GoF） | 代理、策略、适配器、模板方法 | 基础 |
| Patterns of Enterprise Application Architecture | Martin Fowler | 企业应用分层、事务、数据访问模式 | 进阶 |

### Pro Spring 6

- 作者：Iuliana Cosmina、Rob Harrop、Chris Schaefer、Clarence Ho。
- 出版社：Apress，2023。
- 适合：IoC、配置、生命周期、AOP、Spring MVC、事务管理。
- 推荐程度：高。
- 出版社介绍：<https://link.springer.com/book/10.1007/978-1-4842-8640-1>

### Spring in Action, Sixth Edition

- 作者：Craig Walls。
- 出版社：Manning，2022。
- 适合：建立 Spring 整体认知和开发实践。
- 注意：本版主要覆盖 Spring 5.3 和 Spring Boot 2.4，不能当作 Spring 7 / Boot 4 的 API 手册。
- 出版社介绍：<https://www.manning.com/books/spring-in-action-sixth-edition>

### Design Patterns（GoF）

建议重点阅读：

- Proxy：对应 Spring AOP。
- Factory Method：对应对象创建机制。
- Strategy：对应 HandlerMapping 等策略接口。
- Adapter：对应 HandlerAdapter。
- Template Method：对应 Spring 模板类及容器生命周期。
- Observer：对应 ApplicationEvent。
- Chain of Responsibility：对应 FilterChain 和拦截器链。

不要把 Spring 的所有设计都强行归入某一种 GoF 模式。重点是理解设计模式在实际源码中的组合方式。

## 8.3 官方课程

| 课程 | 适合模块 | 用途 | 链接 |
|---|---|---|---|
| Spring Framework Essentials | M2、M3、M4 | 容器、生命周期、AOP、事务、测试 | <https://spring.academy/courses/spring-framework-essentials> |
| Spring Boot | M6、M7 | Boot 特性、应用开发、测试和 Actuator | <https://spring.academy/courses/spring-boot> |
| Building a REST API with Spring Boot | M5、M6 | 从 REST 项目反向理解 Boot 和 MVC | <https://spring.academy/courses> |
| Spring Academy 全部课程 | 全专题 | 查找更新的官方课程 | <https://spring.academy/> |

课程目录、课时与内容可能随时间调整，以课程页面当前信息为准。

## 8.4 重要论文与研究成果如何选择

| 资料类型 | 推荐研究对象 | 价值 |
|---|---|---|
| 框架设计历史 | Rod Johnson 早期 J2EE 相关著作 | 理解 Spring 的设计动机 |
| 架构规范 | Jakarta Servlet Specification | 理解 MVC 的底层运行契约 |
| 框架发布说明 | Spring Framework Release Notes | 理解重要架构演进 |
| 源码与测试 | Spring Framework 对应版本源码和测试 | 验证真实实现 |
| 自动配置设计 | Spring Boot AutoConfiguration | 理解扩展机制 |
| 生产案例 | Spring PetClinic 等示例项目 | 理解组件如何组合 |

---

# 9. 分阶段研究路线

整个专题建议采用四个阶段，但各阶段不应完全割裂。

## 阶段一：基础阶段——建立整体认知

**目标：弄清 Spring 是什么，以及为什么需要它。**

| 研究模块 | 学习内容 |
|---|---|
| M1 | Java 反射、代理、注解、Servlet 基础 |
| M2 | IoC、DI、Bean、BeanFactory |
| M6 | Spring、Spring Boot、Spring MVC 的职责边界 |

核心研究问题：

1. Spring 解决了哪些传统 Java 开发问题？
2. IoC 和 DI 的区别是什么？
3. Bean 与普通 Java 对象有何区别？
4. BeanDefinition 和 Bean 实例是什么关系？
5. ApplicationContext 与 BeanFactory 有什么差别？
6. Spring Framework、Boot、MVC 如何协作？

推荐资料：

- Pro Spring 6 的 Spring 基础与 IoC 章节。
- Spring Framework Reference 的 IoC Container。
- Spring Framework Essentials 官方课程。

实践任务：

- 用纯 Java 创建一个有依赖关系的业务对象。
- 使用 `AnnotationConfigApplicationContext` 管理对象。
- 分别使用 XML、Java Config、注解注册 Bean。
- 对比普通对象创建和容器管理的差异。

阶段成果：能够不依赖 Spring Boot，仅利用 Spring Framework 创建一个完整的小型应用容器。

## 阶段二：核心阶段——深入启动、容器与请求执行

**目标：理解 Spring 的运行机制。** 这是整个专题投入精力最多的阶段。

### A. IoC 与 Bean 生命周期

研究重点：

1. BeanDefinition 如何产生？
2. BeanDefinition 如何注册？
3. Spring 如何解决依赖？
4. Bean 如何实例化？
5. 属性如何注入？
6. 初始化回调如何执行？
7. BeanPostProcessor 如何工作？
8. AOP 代理如何生成？

实践任务：实现一个自定义 BeanPostProcessor，并通过日志输出 Bean 的创建及初始化过程。

### B. Spring Boot 启动流程

研究重点：

1. SpringApplication 如何创建？
2. Environment 何时准备？
3. ApplicationContext 如何选择？
4. ConfigurationClassPostProcessor 做了什么？
5. 自动配置如何加载？
6. 容器什么时候实例化单例 Bean？
7. 内嵌 Tomcat 什么时候启动？
8. ApplicationReadyEvent 什么时候触发？

实践任务：构建一个简单 Boot 应用，在启动事件与关键容器节点注册监听器或扩展组件，记录事件触发顺序。事件名称和可用时机应以目标 Boot 版本为准，可重点观察：

- ApplicationStartingEvent。
- ApplicationEnvironmentPreparedEvent。
- ApplicationContextInitializedEvent。
- ApplicationPreparedEvent。
- ContextRefreshedEvent。
- ApplicationStartedEvent。
- ApplicationReadyEvent。

### C. Spring MVC 请求执行流程

研究重点：

1. Servlet 容器什么时候调用 DispatcherServlet？
2. DispatcherServlet 如何获得 Handler？
3. RequestMappingHandlerMapping 如何注册映射？
4. RequestMappingHandlerAdapter 如何调用方法？
5. 参数解析器如何解析不同类型参数？
6. HttpMessageConverter 如何转换 JSON？
7. 异常处理器如何工作？

实践任务：构建一个 REST 接口，在每个关键组件设置断点，观察整个调用过程。

**阶段二的核心标准：能够对着一份源码解释一个应用从启动到处理 HTTP 请求的完整流程。**

## 阶段三：进阶阶段——研究扩展机制和内部设计

**目标：从框架使用者转变为框架机制理解者。**

| 主题 | 研究内容 | 实践目标 |
|---|---|---|
| IoC 扩展 | BFPP、BDRPP、BPP | 自定义 Bean 注册和增强 |
| AOP | Proxy、Advisor、Interceptor | 实现自定义方法拦截 |
| Boot | AutoConfiguration、Condition | 实现自动配置 |
| MVC | HandlerMapping、Adapter | 自定义 MVC 组件 |
| 参数解析 | ArgumentResolver | 自定义 Controller 参数 |
| 响应处理 | HttpMessageConverter | 定义自有响应数据格式 |
| 生命周期 | Lifecycle、Events | 实现自定义启动和关闭机制 |
| 应用上下文 | Parent/Child Context | 理解传统 Web 多容器模型 |

建议专门研究四种扩展：

1. BeanPostProcessor：自定义对象增强。
2. ImportBeanDefinitionRegistrar：自定义 Bean 注册。
3. AutoConfiguration：自定义自动配置。
4. HandlerMethodArgumentResolver：扩展 Spring MVC 参数解析。

## 阶段四：应用阶段——真实系统与独立设计

**目标：将框架机制应用到真实项目架构中。**

建议完成下面四个项目。

### 项目 A：自定义 Spring 容器组件

实现一个能够自动注册、初始化、增强和销毁指定对象的扩展组件。

### 项目 B：自定义 Spring Boot Starter

开发一个统一的请求日志与 Trace 组件，支持外部配置和默认自动装配。

### 项目 C：自定义 Spring MVC 扩展

实现一个：

- 自定义参数解析器。
- 请求拦截器。
- 统一异常处理机制。
- 自定义 HttpMessageConverter。

### 项目 D：Spring 源码调试工程

建立一个小型源码实验仓库，包含：

- Spring Core 容器启动。
- Bean 生命周期追踪。
- AOP 代理追踪。
- Boot 启动过程追踪。
- MVC 请求执行追踪。

### 四个阶段的前置依赖图

```mermaid
flowchart TD
    A[Java 基础：反射、注解、代理] --> B[IoC 与 BeanDefinition]
    B --> C[Bean 生命周期]
    C --> D[Bean 扩展机制]
    D --> E[AOP 与事务]
    B --> F[Spring Boot 启动]
    C --> F
    D --> F
    A --> G[Servlet 基础]
    G --> H[Spring MVC 请求机制]
    B --> H
    F --> I[Boot Web 自动配置]
    H --> I
    E --> J[企业级应用扩展]
    I --> J
    J --> K[独立设计 Starter 和 MVC 扩展]
```

## 9.1 源码阅读的推荐优先级

### 第一优先级：必须深入源码

1. **Spring 容器刷新：** `AbstractApplicationContext#refresh`
2. **Bean 创建过程：** `AbstractAutowireCapableBeanFactory#doCreateBean`
3. **依赖注入和 Bean 初始化：** `populateBean`、`initializeBean`
4. **Spring Boot 启动：** `SpringApplication#run`
5. **Spring MVC 分发：** `DispatcherServlet#doDispatch`
6. **Controller 方法调用：** `RequestMappingHandlerAdapter`、`InvocableHandlerMethod`

### 第二优先级：理解实现原理

- ConfigurationClassPostProcessor。
- AutowiredAnnotationBeanPostProcessor。
- AbstractAutoProxyCreator。
- TransactionInterceptor。
- RequestMappingHandlerMapping。
- HandlerMethodArgumentResolverComposite。
- HandlerMethodReturnValueHandlerComposite。

### 第三优先级：根据实际需要扩展

Spring Security、Spring Data、Spring Cloud、WebFlux、AOT、Native Image 等。

---

# 10. 总体知识架构图

本专题建议采用四张核心图，而不是把所有知识都堆在一张大图里：整体架构、启动流程、Bean 生命周期、MVC 请求执行。

## 10.1 宏观总览图

```mermaid
flowchart TB
    JAVA["Java 运行基础\nJVM / Reflection / Annotation / Proxy"]
    SERVLET["Servlet 与 HTTP\nTomcat / Filter / Request / Response"]

    subgraph FRAMEWORK["Spring Framework"]
        CORE["Spring Core\nIoC / DI / BeanFactory"]
        LIFE["Bean Lifecycle\nBeanDefinition / PostProcessor"]
        AOP["AOP / Transaction / Events"]
        MVC["Spring MVC\nDispatcherServlet / Handler"]
    end

    subgraph BOOT["Spring Boot"]
        RUN["SpringApplication\nApplicationContext"]
        AUTO["Auto Configuration\nCondition / Starter"]
        WEB["Web Server Integration\nTomcat / Jetty"]
        OBS["Actuator / Metrics / AOT"]
    end

    subgraph ECOSYSTEM["Spring Ecosystem"]
        SECURITY["Spring Security"]
        DATA["Spring Data"]
        CLOUD["Spring Cloud"]
        MSG["Spring Messaging"]
    end

    JAVA --> CORE
    JAVA --> LIFE
    JAVA --> AOP
    JAVA --> MVC
    SERVLET --> MVC
    CORE --> LIFE
    CORE --> AOP
    CORE --> MVC
    CORE --> RUN
    LIFE --> AUTO
    RUN --> AUTO
    AUTO --> WEB
    MVC --> WEB
    WEB --> OBS
    CORE --> SECURITY
    CORE --> DATA
    CORE --> CLOUD
    CORE --> MSG
    AUTO -.自动装配.-> SECURITY
    AUTO -.自动装配.-> DATA
    AUTO -.自动装配.-> CLOUD
    AUTO -.自动装配.-> MSG
```

图中重点：Java 提供运行时基础能力；Spring Framework 提供核心容器和应用开发基础设施；Spring MVC 使用 Servlet 规范实现 Web 请求处理；Spring Boot 负责组织和自动配置应用；Spring 生态项目在核心框架基础上提供更多专业功能。

## 10.2 Spring Boot 启动流程图

```mermaid
flowchart TD
    A[main(args)] --> B[SpringApplication.run]
    B --> C[SpringApplication 初始化]
    C --> D[准备 SpringApplicationRunListener]
    D --> E[ApplicationStartingEvent]
    E --> F[准备 Environment]
    F --> G[加载 ConfigData / Profiles]
    G --> H[ApplicationEnvironmentPreparedEvent]
    H --> I[创建 ApplicationContext]
    I --> J[调用 ApplicationContextInitializer]
    J --> K[ApplicationContextInitializedEvent]
    K --> L[加载应用配置源与 BeanDefinition]
    L --> M[ApplicationPreparedEvent]
    M --> N[ApplicationContext.refresh]

    subgraph REFRESH[Spring 容器刷新过程]
        N --> O[准备 BeanFactory]
        O --> P[BeanFactoryPostProcessor]
        P --> Q[解析配置类与自动配置]
        Q --> R[注册 BeanPostProcessor]
        R --> S[初始化容器基础组件]
        S --> T[实例化非懒加载 Singleton]
        T --> U[依赖注入与 Bean 初始化]
        U --> V[Context Refresh 完成]
    end

    V --> W[Web Server 启动完成]
    W --> X[ApplicationStartedEvent]
    X --> Y[ApplicationRunner / CommandLineRunner]
    Y --> Z[ApplicationReadyEvent]
    Z --> AA[ReadinessState.ACCEPTING_TRAFFIC]
```

研究这张图时，最重要的是追踪：

- 谁负责调用 `refresh()`？
- 谁负责解析应用配置？
- 谁负责 BeanDefinition 的注册？
- 自动配置在哪个阶段发挥作用？
- 谁创建和启动 Tomcat？
- 应用什么时候才真正进入 Ready 状态？

这张图是宏观理解模型。不同 Boot 版本的事件、配置准备和 Web Server 启动细节可能有所差异，应回到固定版本源码校验。

## 10.3 Bean 生命周期与扩展机制图

```mermaid
flowchart TD
    A[Bean Definition Registration] --> B[BeanDefinitionRegistryPostProcessor]
    B --> C[BeanFactoryPostProcessor]
    C --> D[Instantiate Bean]
    D --> E[Populate Properties]
    E --> F[Dependency Injection]
    F --> G[Aware Callbacks]
    G --> H[BeanPostProcessor Before]
    H --> I[Initialization Callbacks]
    I --> J[@PostConstruct]
    J --> K[InitializingBean]
    K --> L[Custom Init Method]
    L --> M[BeanPostProcessor After]
    M --> N{需要代理增强？}
    N -->|是| O[AOP Proxy]
    N -->|否| P[原始 Bean]
    O --> Q[Bean Ready]
    P --> Q
    Q --> R[Application Running]
    R --> S[PreDestroy]
    S --> T[DisposableBean]
    T --> U[Destroy Method]
```

注意：这是一张概念归纳图，不是所有接口在任何容器配置下都一定执行的机械清单。例如，某些初始化处理本身由特定 BeanPostProcessor 实现，AOP 代理也不是所有 Bean 都需要。

## 10.4 Spring MVC HTTP 请求时序图

```mermaid
sequenceDiagram
    autonumber
    participant Client as HTTP Client
    participant Tomcat as Servlet Container
    participant Filter as Filter Chain
    participant DS as DispatcherServlet
    participant HM as HandlerMapping
    participant HI as HandlerInterceptor
    participant HA as HandlerAdapter
    participant AR as ArgumentResolver
    participant C as Controller
    participant RH as ReturnValueHandler
    participant MC as HttpMessageConverter

    Client->>Tomcat: HTTP Request
    Tomcat->>Filter: Servlet Filter Chain
    Filter->>DS: Forward Request
    DS->>DS: doService / doDispatch
    DS->>HM: getHandler(request)
    HM-->>DS: HandlerExecutionChain
    DS->>HI: preHandle()
    HI-->>DS: true
    DS->>HA: getHandlerAdapter(handler)
    HA->>AR: resolveArguments()
    AR-->>HA: Controller Arguments
    HA->>C: invokeHandlerMethod()
    C-->>HA: Return Value
    HA->>RH: Handle Return Value
    RH->>MC: Write Response Body
    MC-->>Client: HTTP Response
    DS->>HI: postHandle()
    DS->>HI: afterCompletion()
```

注：图中将响应写回客户端和拦截器回调简化展示，实际同步流程由容器的请求线程完成，HTTP 响应可能在 `postHandle` 之前就已经写出；异常情况则由 `HandlerExceptionResolver` 介入。异步请求还会增加 Servlet Async Dispatch 及其相应回调。

## 10.5 后续转化为 draw.io 的结构

建议使用 draw.io 维护可编辑的正式架构图，将节点与关系独立管理。

| 节点类别 | 视觉分组 | 代表节点 |
|---|---|---|
| Java 基础 | 基础层 | Reflection、Proxy |
| Spring 容器 | 容器层 | BeanFactory、ApplicationContext |
| 生命周期 | 扩展层 | BeanPostProcessor、FactoryBean |
| AOP | 增强层 | Proxy、Advisor |
| Boot | 启动层 | SpringApplication、AutoConfiguration |
| Servlet | Web 基础层 | Tomcat、Filter |
| MVC | 请求层 | DispatcherServlet、HandlerMapping |
| 生态 | 应用扩展层 | Security、Data、Cloud |

连线建议使用明确的关系词：

| 起点 | 关系 | 终点 |
|---|---|---|
| SpringApplication | 创建 | ApplicationContext |
| ApplicationContext | 持有 / 管理 | BeanFactory |
| BeanFactory | 解析 | BeanDefinition |
| BeanFactoryPostProcessor | 修改 | BeanDefinition |
| BeanPostProcessor | 处理 | Bean 实例 |
| AutoConfiguration | 注册 | BeanDefinition |
| DispatcherServlet | 委托 | HandlerMapping |
| HandlerMapping | 返回 | HandlerExecutionChain |
| DispatcherServlet | 调用 | HandlerAdapter |
| HandlerAdapter | 调用 | Controller |
| ReturnValueHandler | 使用 | HttpMessageConverter |

不要把“使用”“创建”“实现”“继承”“委托”“注册”统一画成普通箭头。不同关系应该有不同连线含义。

---

# 11. 长期知识库组织建议

Spring 是一个非常适合进行源码级长期知识积累的技术专题。建议不要单纯按照书籍章节建立文件夹，而是按照前面的八个研究模块维护一套稳定的知识目录。

## 11.1 推荐目录结构

```text
20_Areas/
│
└── Spring/
    │
    ├── 00_专题总览/
    │   ├── Spring研究总览.md
    │   ├── Spring技术体系.md
    │   ├── Spring版本演进.md
    │   └── Spring核心知识地图.md
    │
    ├── 01_Java运行基础/
    │   ├── Java反射机制.md
    │   ├── Java动态代理.md
    │   ├── Java注解机制.md
    │   ├── Java泛型与类型信息.md
    │   └── Servlet运行机制.md
    │
    ├── 02_Spring核心容器/
    │   ├── IoC与DI.md
    │   ├── BeanFactory.md
    │   ├── ApplicationContext.md
    │   ├── BeanDefinition.md
    │   ├── Bean注册机制.md
    │   ├── 依赖注入机制.md
    │   └── BeanScope.md
    │
    ├── 03_Bean生命周期与扩展/
    │   ├── Bean完整生命周期.md
    │   ├── BeanFactoryPostProcessor.md
    │   ├── BeanDefinitionRegistryPostProcessor.md
    │   ├── BeanPostProcessor.md
    │   ├── FactoryBean.md
    │   ├── Aware机制.md
    │   ├── 初始化与销毁回调.md
    │   └── Spring扩展点地图.md
    │
    ├── 04_AOP与基础设施/
    │   ├── SpringAOP原理.md
    │   ├── JDK动态代理与CGLIB.md
    │   ├── Advisor与Advice.md
    │   ├── 声明式事务.md
    │   ├── TransactionInterceptor.md
    │   ├── Spring事件机制.md
    │   └── Spring资源管理.md
    │
    ├── 05_SpringMVC/
    │   ├── SpringMVC整体架构.md
    │   ├── DispatcherServlet.md
    │   ├── HandlerMapping.md
    │   ├── HandlerAdapter.md
    │   ├── Controller执行过程.md
    │   ├── 参数解析机制.md
    │   ├── WebDataBinder.md
    │   ├── HttpMessageConverter.md
    │   ├── HandlerInterceptor.md
    │   ├── HandlerExceptionResolver.md
    │   └── MVC完整请求链路.md
    │
    ├── 06_SpringBoot/
    │   ├── SpringBoot整体架构.md
    │   ├── SpringApplication启动流程.md
    │   ├── ApplicationContext创建.md
    │   ├── ConfigData配置加载.md
    │   ├── 自动配置原理.md
    │   ├── Conditional机制.md
    │   ├── SpringBootStarter.md
    │   ├── 内嵌Tomcat启动.md
    │   └── SpringBoot扩展点.md
    │
    ├── 07_测试诊断与运行管理/
    │   ├── SpringTest.md
    │   ├── MockMvc.md
    │   ├── SpringBootTest.md
    │   ├── Spring启动性能分析.md
    │   ├── ConditionEvaluationReport.md
    │   └── Actuator与监控.md
    │
    ├── 08_Spring生态/
    │   ├── SpringSecurity.md
    │   ├── SpringData.md
    │   ├── SpringCloud.md
    │   ├── SpringIntegration.md
    │   └── SpringMessaging.md
    │
    ├── 90_源码追踪/
    │   ├── AbstractApplicationContext.md
    │   ├── AbstractAutowireCapableBeanFactory.md
    │   ├── SpringApplication.md
    │   ├── DispatcherServlet.md
    │   └── RequestMappingHandlerAdapter.md
    │
    ├── 91_实践实验/
    │   ├── 实验01_IoC容器.md
    │   ├── 实验02_Bean生命周期.md
    │   ├── 实验03_AOP代理.md
    │   ├── 实验04_Boot启动追踪.md
    │   ├── 实验05_MVC请求追踪.md
    │   └── 实验06_自定义Starter.md
    │
    └── 99_研究问题/
        ├── 待研究问题.md
        ├── 版本差异.md
        └── 知识缺口.md
```

这套结构的特点：

- `00` 用于宏观认知。
- `01–08` 用于稳定知识分类。
- `90` 保存源码阅读记录。
- `91` 保存可复现的实验。
- `99` 保存尚未解决的问题。

不要把每一个 Java 类都变成一个知识文件。只有具备独立机制、设计目的或实际研究价值的对象才值得单独建档。

## 11.2 建立五种核心知识库

| 知识库 | 保存什么 | 示例 |
|---|---|---|
| 核心概念库 | 概念、定义、区别 | IoC、BeanDefinition |
| 核心理论库 | 设计原理、架构思想 | 依赖倒置、代理模式 |
| 源码研究库 | 类、方法、执行过程 | refresh、doCreateBean |
| 实践实验库 | 可运行代码和验证结果 | 自定义 BPP |
| 问题研究库 | 机制疑问、异常案例 | 事务自调用失效 |

另外，建议保留独立的资料索引，将官方文档、论文、书籍、课程等与对应知识模块互相链接。

## 11.3 核心知识笔记的统一模板

```markdown
---
topic: Spring
module: Spring核心容器
concept_type: mechanism
framework_version:
  - Spring 7.x
  - Spring 5.2.5
status: researching
source_type:
  - official-docs
  - source-code
related:
  - "[[IoC与DI]]"
  - "[[BeanFactory]]"
---

# 研究主题

## 1. 核心问题

这个机制试图解决什么问题？

## 2. 基础概念

涉及哪些前置概念？

## 3. 设计原理

为什么需要这种设计？

## 4. 内部运行机制

从输入到输出的完整执行流程。

## 5. 核心源码

关键类、接口、方法及其调用关系。

## 6. 扩展机制

该机制允许哪些定制和扩展？

## 7. 版本差异

不同版本有什么变化？

## 8. 实践案例

使用代码验证运行机制。

## 9. 典型问题与局限

哪些情况下可能失效？

## 10. 知识关联

### 前置知识

### 相关机制

### 后续研究方向

## 11. 资料来源

官方文档、源码、书籍及其他可靠资料。

## 12. 我的理解

用自己的语言解释这个机制。
```

## 11.4 为源码研究建立专门的知识关联

每个重要源码笔记至少维护以下信息：

| 属性 | 示例 |
|---|---|
| 类名称 | AbstractApplicationContext |
| 所属模块 | spring-context |
| 包名 | org.springframework.context.support |
| 关键方法 | refresh() |
| 所在阶段 | Container Refresh |
| 前置对象 | ConfigurableListableBeanFactory |
| 调用对象 | BeanFactoryPostProcessor 等 |
| 输入 | 容器配置与 Bean 定义 |
| 输出 | 初始化完成的容器 |
| 版本 | 7.x |
| 关联机制 | Bean 生命周期、Boot 启动 |

**源码笔记不要只记录代码做了什么，还要记录为什么这么做、发生在整个生命周期的哪个位置，以及它与其他扩展点有什么关系。**

## 11.5 知识图谱长期维护机制

建议明确几种关联关系：

- `depends-on`：前置依赖。
- `registers`：注册。
- `creates`：创建。
- `injects`：注入。
- `wraps`：包装。
- `delegates-to`：委托。
- `implements`：实现。
- `extends`：继承。
- `invokes`：调用。
- `replaces`：替换。
- `evolves-into`：演化为。

例如：

```text
SpringApplication
    |
    | creates
    v
ApplicationContext
    |
    | owns
    v
BeanFactory
    |
    | manages
    v
BeanDefinition
    |
    | creates
    v
Bean
    |
    | processed-by
    v
BeanPostProcessor
    |
    | may-wrap-with
    v
AOP Proxy
```

后续无论学习新的 Starter、Spring Security，还是 Spring Data，都可以通过已有知识图谱将新机制连接起来，而不是不断增加孤立的知识节点。

---

# 12. 值得进一步深入研究的关键问题

这一部分不是普通的待办清单，而是未来可以持续进行源码研究、实验验证和架构分析的研究问题库。

## 12.1 Spring 核心容器研究问题

| 编号 | 研究问题 | 研究价值 |
|---|---|---|
| Q01 | Spring 为什么需要 BeanDefinition，而不是直接根据配置创建 Bean？ | 理解容器架构 |
| Q02 | BeanFactory 和 ApplicationContext 的真实职责边界是什么？ | 理解容器抽象 |
| Q03 | XML、注解、Java Config 最终如何统一转化为 BeanDefinition？ | 理解配置解析 |
| Q04 | Spring 如何确定 Bean 的实例化顺序和依赖关系？ | 理解依赖解析 |
| Q05 | Bean 生命周期各个回调接口的严格执行顺序是什么？ | 理解对象生命周期 |
| Q06 | BeanFactoryPostProcessor 与 BeanPostProcessor 为什么需要分离？ | 理解扩展设计 |
| Q07 | Spring 如何通过三级缓存处理特定的循环依赖问题？ | 理解单例创建机制 |
| Q08 | FactoryBean 为什么需要独立于普通 Bean 的创建机制？ | 理解工厂模式 |
| Q09 | Spring 如何保证 Singleton Bean 创建和访问的线程安全？ | 理解并发管理 |

Q07 尤其值得独立研究。它能够将对象创建、属性注入、早期对象引用、代理包装等多个知识点连接起来。

## 12.2 Spring Boot 启动与自动配置研究问题

| 编号 | 研究问题 | 研究价值 |
|---|---|---|
| Q10 | SpringApplication.run() 从执行到返回经历了哪些完整步骤？ | 启动主流程 |
| Q11 | SpringApplication 与 ApplicationContext 是什么关系？ | 启动与容器边界 |
| Q12 | Environment 如何加载和管理不同配置来源？ | 配置系统 |
| Q13 | ConfigurationClassPostProcessor 如何处理 @Configuration？ | 配置类解析 |
| Q14 | AutoConfigurationImportSelector 如何参与自动配置？ | 自动装配机制 |
| Q15 | @ConditionalOnClass 和 @ConditionalOnMissingBean 如何工作？ | 条件机制 |
| Q16 | Starter 和 AutoConfiguration 为什么要分离？ | 模块化设计 |
| Q17 | 内嵌 Tomcat 是如何被创建、初始化和启动的？ | Web 服务启动 |
| Q18 | 为什么 ApplicationRunner 在 ApplicationStartedEvent 之后执行？ | 启动生命周期 |
| Q19 | Spring Boot AOT 如何改变传统运行时处理方式？ | 进阶运行机制 |

其中 Q10、Q13、Q14、Q17 应该作为 Spring Boot 源码研究的四大核心问题。

## 12.3 Spring MVC 请求处理研究问题

| 编号 | 研究问题 | 研究价值 |
|---|---|---|
| Q20 | Tomcat 是如何将 HTTP 请求交给 DispatcherServlet 的？ | 网络到 Servlet |
| Q21 | DispatcherServlet 的 doDispatch() 完整执行流程是什么？ | 请求分发 |
| Q22 | RequestMappingHandlerMapping 如何扫描和注册 Controller？ | 路由注册 |
| Q23 | 多个 Controller 映射产生冲突时如何处理？ | 路由匹配 |
| Q24 | HandlerAdapter 如何调用带有不同注解的 Controller 方法？ | 方法调用 |
| Q25 | HandlerMethodArgumentResolver 如何实现参数解析？ | 参数处理 |
| Q26 | @RequestBody 如何通过消息转换器完成 JSON 反序列化？ | 数据转换 |
| Q27 | @ResponseBody 如何完成对象到 JSON 的序列化？ | 响应处理 |
| Q28 | HttpMessageConverter 如何选择合适的转换器？ | 内容协商 |
| Q29 | HandlerInterceptor 与 Filter 的执行顺序及边界是什么？ | 请求拦截 |
| Q30 | HandlerExceptionResolver 的异常处理顺序是什么？ | 异常处理 |
| Q31 | Spring MVC 如何实现异步请求和再次分派？ | 异步机制 |

建议把 Q20–Q30 单独作为一个长期维护的专题：**《Spring MVC：从 HTTP 到 Controller 的完整执行过程》**。不要仅研究 Controller 调用，还要将 Tomcat、Servlet、Filter、线程模型纳入整体理解。

## 12.4 Spring 扩展机制研究问题

| 编号 | 研究问题 | 实际应用 |
|---|---|---|
| Q32 | Spring 如何允许开发者自定义 Bean 实例化过程？ | 自定义容器 |
| Q33 | 如何实现全局 BeanPostProcessor？ | 统一对象增强 |
| Q34 | 如何动态注册 BeanDefinition？ | 插件化组件 |
| Q35 | 如何实现一个支持自动配置的 Starter？ | 基础组件封装 |
| Q36 | 如何自定义 HandlerMethodArgumentResolver？ | MVC 扩展 |
| Q37 | 如何自定义 HttpMessageConverter？ | 协议及格式扩展 |
| Q38 | 如何实现统一请求日志与链路追踪？ | 系统基础设施 |
| Q39 | 如何扩展 Spring 的事件和生命周期管理？ | 应用生命周期 |

## 12.5 版本演进与未来研究问题

- Q40：Spring Framework 5、6、7 的容器实现有哪些重要变化？
- Q41：从 `javax` 到 `jakarta` 的命名空间转换具体影响哪些模块？
- Q42：Spring Boot 2、3、4 的自动配置机制如何演进？
- Q43：AOT 如何改变传统依赖反射的机制？
- Q44：Spring MVC 和 WebFlux 的架构差异是什么？
- Q45：Spring 模块化如何影响工程依赖及应用组织？
- Q46：Spring 的传统代理模式与原生编译之间有什么约束？

## 12.6 最值得优先深入的十个问题

| 排名 | 研究问题 | 研究价值 |
|---|---|---|
| 01 | Spring IoC 容器如何从 BeanDefinition 创建 Bean？ | 理解整个容器 |
| 02 | Spring Bean 完整生命周期及扩展点是什么？ | 理解框架扩展 |
| 03 | BeanFactoryPostProcessor 和 BeanPostProcessor 有何区别？ | 理解容器内部机制 |
| 04 | Spring AOP 如何创建代理对象并执行拦截链？ | 理解方法增强 |
| 05 | SpringApplication.run() 的完整启动流程是什么？ | 理解 Boot 启动 |
| 06 | Spring Boot 自动配置的发现、筛选与注册如何实现？ | 理解自动装配 |
| 07 | 内嵌 Tomcat 如何与 ApplicationContext 协作启动？ | 理解 Web 服务启动 |
| 08 | DispatcherServlet#doDispatch() 的完整执行流程是什么？ | 理解 MVC 主入口 |
| 09 | HandlerMapping、HandlerAdapter 和参数解析器如何协作？ | 理解请求处理内部结构 |
| 10 | HttpMessageConverter 与异常处理机制如何工作？ | 理解 HTTP 响应 |

---

# 13. 专题初始化总结与研究建议

## 13.1 Spring 核心知识的四大支柱

### 01. IoC 容器系统

Spring 如何描述、注册、创建、组织和管理对象。

### 02. 生命周期与扩展系统

Spring 如何在对象的创建、初始化和调用过程中允许增强和定制。

### 03. 应用启动与自动装配系统

Spring Boot 如何加载配置、建立容器、注册组件并启动应用。

### 04. Web 请求处理系统

Spring MVC 如何借助 Servlet 容器、DispatcherServlet 和各种 Handler 组件处理网络请求。

## 13.2 建议的实际研究顺序

```text
第一阶段：建立 Spring 的基础认知

Java Reflection
    ↓
IoC / DI
    ↓
BeanDefinition
    ↓
BeanFactory
    ↓
ApplicationContext

第二阶段：理解容器内部运行

AbstractApplicationContext
    ↓
refresh()
    ↓
BeanFactoryPostProcessor
    ↓
BeanPostProcessor
    ↓
doCreateBean()
    ↓
AOP Proxy

第三阶段：研究 Spring Boot

SpringApplication.run()
    ↓
Environment
    ↓
ApplicationContext
    ↓
ConfigurationClassPostProcessor
    ↓
AutoConfiguration
    ↓
Embedded Tomcat

第四阶段：研究 Spring MVC

Servlet Container
    ↓
FilterChain
    ↓
DispatcherServlet
    ↓
HandlerMapping
    ↓
HandlerAdapter
    ↓
ArgumentResolver
    ↓
Controller
    ↓
ReturnValueHandler
    ↓
HttpMessageConverter
    ↓
HTTP Response

第五阶段：掌握扩展机制

BeanPostProcessor
    ↓
自定义 AutoConfiguration
    ↓
自定义 Starter
    ↓
自定义 HandlerMethodArgumentResolver
    ↓
自定义 HttpMessageConverter
```

## 13.3 如何判断真正掌握了 Spring？

| 能力 | 验收标准 |
|---|---|
| 容器理解 | 能独立解释 Bean 从定义到创建的完整过程 |
| 生命周期理解 | 能够准确说明关键扩展接口的执行位置 |
| 启动流程理解 | 能从 main 方法一直追踪到 ApplicationReadyEvent |
| MVC 理解 | 能逐步解释一个 HTTP 请求如何执行到 Controller |
| 扩展能力 | 能独立编写一个自定义 Starter |
| 源码研究能力 | 遇到陌生机制，能够从接口找到实现和调用链 |
| 诊断能力 | 能解释 Bean 冲突、依赖注入失败、事务失效、请求参数异常等问题 |
| 版本理解 | 能判断旧项目代码与现代 Spring 版本之间的兼容边界 |

## 13.4 建议的实际研究工程

建议同时维护三个独立的 Git 项目：

| 项目 | 主要目的 | 核心内容 |
|---|---|---|
| spring-core-labs | 研究 Framework | IoC、Bean 生命周期、AOP |
| spring-boot-labs | 研究 Boot | 启动流程、自动配置、Starter |
| spring-mvc-labs | 研究 MVC | DispatcherServlet、参数解析、响应处理 |

其中 `spring-mvc-labs` 特别建议保留一个不依赖 Spring Boot 自动配置的传统 Servlet + Spring MVC 示例。这样可以清晰地区分：

- Servlet 容器提供的能力。
- Spring Framework 自己提供的能力。
- Spring Boot 自动提供的能力。

这对于理解三者的职责边界非常重要。

## 13.5 专题最终应形成的核心知识产品

1. 一张 Spring 整体架构图。
2. 一张 Spring Boot 完整启动流程图。
3. 一张 Spring Bean 生命周期及扩展点图。
4. 一张 Spring MVC HTTP 请求完整执行时序图。
5. 一套可搜索的 Spring 核心源码笔记。
6. 三个可运行的源码实验工程。
7. 一套持续维护的版本差异和关键问题研究库。

**最重要的研究原则：每研究一个机制，都要回答四个问题——为什么存在、在什么阶段运行、内部如何实现、如何扩展或替换。**

这四个问题能够将 Spring 的概念、源码、架构和工程实践真正串联起来。

---

# 附录 A：关键源码入口索引

> 以下类名和方法名用于建立源码阅读路线。不同 Spring 版本可能调整内部实现、方法签名或具体调用路径。阅读时务必固定版本 tag，并从目标版本源码确认。

## A.1 Spring Framework 核心容器

```text
org.springframework.beans.factory.BeanFactory
org.springframework.beans.factory.support.AbstractBeanFactory
org.springframework.beans.factory.support.DefaultListableBeanFactory
org.springframework.beans.factory.support.AbstractAutowireCapableBeanFactory
org.springframework.context.ApplicationContext
org.springframework.context.support.AbstractApplicationContext
```

重点方法：

```text
AbstractApplicationContext#refresh
AbstractApplicationContext#prepareBeanFactory
AbstractApplicationContext#invokeBeanFactoryPostProcessors
AbstractApplicationContext#registerBeanPostProcessors
AbstractApplicationContext#finishBeanFactoryInitialization
AbstractApplicationContext#finishRefresh
AbstractBeanFactory#doGetBean
AbstractAutowireCapableBeanFactory#doCreateBean
AbstractAutowireCapableBeanFactory#createBeanInstance
AbstractAutowireCapableBeanFactory#populateBean
AbstractAutowireCapableBeanFactory#initializeBean
```

## A.2 Spring Boot 启动与自动配置

```text
org.springframework.boot.SpringApplication
org.springframework.boot.autoconfigure.AutoConfigurationImportSelector
org.springframework.boot.autoconfigure.AutoConfiguration
org.springframework.boot.autoconfigure.condition.ConditionalOnClass
org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean
org.springframework.boot.web.servlet.context.ServletWebServerApplicationContext
```

重点方法及机制：

```text
SpringApplication#run
SpringApplication#prepareEnvironment
SpringApplication#createApplicationContext
SpringApplication#prepareContext
SpringApplication#refreshContext
AutoConfigurationImportSelector
ConfigurationClassPostProcessor
ConditionEvaluator
```

## A.3 Spring MVC

```text
org.springframework.web.servlet.DispatcherServlet
org.springframework.web.servlet.FrameworkServlet
org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping
org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerAdapter
org.springframework.web.method.support.InvocableHandlerMethod
org.springframework.web.method.support.HandlerMethodArgumentResolver
org.springframework.web.method.support.HandlerMethodReturnValueHandler
org.springframework.http.converter.HttpMessageConverter
```

重点方法及机制：

```text
DispatcherServlet#doService
DispatcherServlet#doDispatch
RequestMappingHandlerMapping#getHandlerInternal
RequestMappingHandlerAdapter#handleInternal
InvocableHandlerMethod#invokeForRequest
HandlerMethodArgumentResolver#resolveArgument
HandlerMethodReturnValueHandler#handleReturnValue
```

---

# 附录 B：专题研究记录规范

每次深入研究一个主题时，建议记录：

1. **研究问题：** 此次要回答的具体问题是什么？
2. **版本范围：** 研究的是哪个 Spring Framework / Boot 版本？
3. **前置概念：** 需要先理解哪些概念？
4. **官方依据：** 对应的 Reference Documentation、API 文档或规范是什么？
5. **源码入口：** 从哪个类、接口或方法进入？
6. **执行过程：** 调用链如何展开？输入和输出是什么？
7. **扩展点：** 哪些接口可以被定制？
8. **实验验证：** 用什么最小程序或断点验证？
9. **版本差异：** 与旧版本相比有什么变化？
10. **知识关联：** 应该链接到哪些已有笔记？
11. **未解决问题：** 当前还有哪些证据不足或没有验证的结论？
12. **个人总结：** 用自己的语言解释它为什么这样设计。

---

*文档建立日期：2026-12-19*  
*研究范围：Spring Framework、Spring Boot、Spring MVC；重点关注启动流程、扩展机制与 HTTP 请求处理链路。*
