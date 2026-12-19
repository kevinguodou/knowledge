---
title: 市场主流数据库：完整研究专题知识架构
aliases:
  - 数据库系统研究地图
  - 主流数据库研究体系
tags:
  - 数据库
  - DBMS
  - 数据架构
  - 技术研究
status: research-map
created: 2026-12-19
---

# 市场主流数据库：完整研究专题知识架构

> **研究定位：** 从数据库的第一性原理出发，理解不同数据库为什么出现、各自解决什么问题、内部如何运行、适合什么业务场景，以及不同技术路线之间的关系。
>
> **研究视角：** 不以数据库产品名称为主线，而以数据模型、工作负载、存储结构、查询执行、事务机制和分布式架构为主线，再将主流数据库映射到这套理论体系中。

## 目录

- [[#1. 研究专题定位与核心问题]]
- [[#2. 领域整体认知与发展背景]]
- [[#3. 顶层知识架构]]
- [[#4. 一级、二级、三级知识模块详解]]
- [[#5. 核心概念、理论和原理]]
- [[#6. 知识模块之间的逻辑关系]]
- [[#7. 经典案例及其理论价值]]
- [[#8. 权威书籍、论文、课程与资料]]
- [[#9. 分阶段研究路线]]
- [[#10. 总体知识架构图]]
- [[#11. 长期知识库组织建议]]
- [[#12. 值得进一步深入研究的关键问题]]

---

# 1. 研究专题定位与核心问题

## 1.1 数据库究竟解决什么问题？

数据库的本质，是一套帮助计算机系统**可靠地组织、存储、查询、修改和管理数据**的机制。

从第一性原理来看，数据库需要解决六类基础问题：

| 根本问题 | 具体困难 | 数据库提供的能力 |
|---|---|---|
| 数据如何组织 | 数据量大、结构复杂、关系繁多 | 数据模型、表、文档、键值、图等 |
| 数据如何存储 | 数据不能全部放在内存中，需要持久化 | 文件组织、页、索引、存储引擎 |
| 数据如何查找 | 全量扫描成本高，查询条件复杂 | SQL、查询语言、索引、查询优化器 |
| 数据如何正确修改 | 并发访问、事务中断、数据冲突 | 事务、锁、MVCC、日志、恢复 |
| 数据如何扩展 | 单机资源有限，服务可能发生故障 | 复制、分片、分布式事务、共识协议 |
| 数据如何管理 | 数据安全、一致性、备份、监控和维护 | 权限、备份恢复、审计、监控、治理 |

可以把数据库系统抽象为：

```mermaid
flowchart TB
    A[应用程序 / 用户] -->|查询、写入、更新、事务请求| B[数据库管理系统 DBMS]
    B --> C[数据模型与查询接口]
    B --> D[查询解析与优化]
    B --> E[事务与并发控制]
    B --> F[存储与索引管理]
    B --> G[日志与故障恢复]
    B --> H[权限与运维管理]
    C --> I[内存、磁盘、SSD、网络及分布式节点]
    D --> I
    E --> I
    F --> I
    G --> I
    H --> I
```

> 说明：这是概念模型。实际系统中，查询执行、事务管理、存储引擎和运行环境会以不同方式组合。

因此，研究数据库不能只停留在“怎么建表、怎么写 SQL”，而应该进一步理解：**一条 SQL 从应用程序发出后，数据库内部究竟做了什么？数据最终存放在哪里？并发写入如何保证正确？单机失效或节点分区时系统如何处理？**

## 1.2 本专题的研究目标

本专题最终要建立四种能力：

1. **分类能力：** 能够判断一个数据库属于什么技术路线，理解关系型、文档型、键值型、列式、图数据库、向量数据库等类别的本质差异。
2. **机制理解能力：** 能够解释索引、事务、MVCC、WAL、B+Tree、LSM-Tree、查询优化器、复制、分片和共识协议的工作原理。
3. **选型能力：** 面对具体业务需求，能够从数据模型、读写模式、一致性、延迟、吞吐量、容量、成本和运维复杂度进行选择。
4. **架构设计能力：** 能够理解单机数据库、主从架构、分布式数据库、数据仓库、数据湖和多数据库组合架构。

## 1.3 研究对象与边界

本专题中的“市场主流数据库”不等于所有数据库产品的罗列。研究范围分为四层：

| 层次 | 研究对象 | 重点 |
|---|---|---|
| 第一层：理论 | 数据模型、事务理论、存储结构、分布式系统 | 为什么这样设计 |
| 第二层：技术 | 存储引擎、索引、执行引擎、复制和分片 | 如何实现 |
| 第三层：产品 | PostgreSQL、MySQL、Redis、MongoDB、ClickHouse 等 | 各自如何取舍 |
| 第四层：应用 | OLTP、OLAP、缓存、搜索、实时分析、AI 数据检索 | 在什么场景使用 |

**研究边界：**

- 重点研究数据库管理系统（DBMS）、数据库架构、数据存储和查询机制。
- 将缓存、搜索引擎、数据仓库、数据湖、向量检索系统纳入研究，因为它们在现代数据架构中承担重要的数据管理与查询职责。
- 将数据建模、SQL、网络、操作系统、磁盘和分布式系统作为必要的前置知识。
- 暂不深入研究数据库内核源码的每个实现细节，也不把具体厂商的商业许可、价格和部署操作作为主线；这些内容可以在产品专题中单独扩展。

## 1.4 必须区分的几个核心术语

研究数据库时，经常会遇到几个容易混淆的概念。

| 概念 | 含义 | 代表 |
|---|---|---|
| Database | 数据的逻辑集合或组织形式 | MySQL 中的一个数据库 |
| DBMS | 管理数据库的软件系统 | PostgreSQL、MySQL |
| Storage Engine | 负责数据物理存储、索引和相关操作的引擎 | MySQL InnoDB、RocksDB |
| Database Cluster | 多个数据库节点组成的集群 | TiDB Cluster |
| Data Warehouse | 面向分析和报表的数据管理系统 | Snowflake、BigQuery |
| Data Lake | 使用对象存储等保存大规模原始数据的数据架构 | S3 + Parquet |
| Lakehouse | 在数据湖存储上提供表管理、事务和分析能力的架构 | Iceberg + Spark/Trino |
| Database Service | 将数据库作为托管服务提供的平台 | Amazon RDS、Cloud SQL |

特别注意三组容易混淆的关系：

**第一组：数据库模型与存储结构不是一回事。** 关系型数据库可以使用行存储或列存储；非关系型数据库也可能采用不同的底层存储方式。关系型描述的是逻辑数据模型，行存储和列存储描述的是物理组织方式。

**第二组：数据库产品与数据库架构不是一回事。** 例如 PostgreSQL 是产品，MVCC 是并发控制机制，B+Tree 是索引结构，主从复制是部署和高可用机制。

**第三组：数据库与数据基础设施不是一回事。** Kafka、对象存储、数据集成工具、计算引擎可能与数据库协同，但并不都属于传统意义上的 DBMS。

---

# 2. 领域整体认知与发展背景

## 2.1 数据库技术为什么不断演进？

数据库的发展，本质上是计算机系统面对不断变化的数据规模、数据结构、访问方式和可靠性要求，不断进行技术权衡的过程。

```mermaid
flowchart TB
    A[文件系统时代] --> B[层次型 / 网状数据库]
    B --> C[关系型数据库时代]
    C --> D[分布式 NoSQL 时代]
    D --> E[分布式 SQL / NewSQL 时代]
    E --> F[云原生分析与 Lakehouse]
    F --> G[AI 数据检索与向量数据库]
```

这条演化路线并不是新技术完全取代旧技术。关系型数据库仍然承担大量核心交易业务；Redis 并没有取代 MySQL；向量数据库也没有取代传统搜索引擎。不同技术往往是互补关系。

| 发展阶段 | 主要特征 | 主要问题或突破 | 代表技术 / 产品 |
|---|---|---|---|
| 文件系统时代 | 文件、磁盘文件、应用程序直接管理数据 | 数据冗余、共享困难、并发和恢复由应用负责 | 文件系统 |
| 层次型 / 网状数据库 | 树状或网络状结构组织数据 | 访问路径与物理结构耦合较强 | IMS、网状数据库 |
| 关系型数据库时代 | 关系模型、SQL、关系代数、事务和查询优化 | 逻辑组织与物理存储分离 | Oracle、DB2、MySQL、PostgreSQL、SQL Server |
| 分布式 NoSQL 时代 | 分布式存储、水平扩展、可用性 | 按访问模式设计数据模型、分片、复制和一致性 | Dynamo、Bigtable、Cassandra、MongoDB、Redis |
| 分布式 SQL / NewSQL 时代 | SQL 和事务能力与水平扩展结合 | 分布式事务、共识和数据自动分布 | Spanner、TiDB、OceanBase、CockroachDB |
| 云原生分析与 Lakehouse | 存算分离、MPP、对象存储、开放表格式 | 计算与存储独立扩展 | Snowflake、BigQuery、ClickHouse、Iceberg 生态 |
| AI 数据检索时代 | 向量、多模态数据和语义检索 | 高维向量近似最近邻搜索 | Milvus、Qdrant、Weaviate、pgvector |

## 2.2 数据库发展的六个关键驱动力

| 驱动力 | 原有瓶颈 | 推动的技术方向 |
|---|---|---|
| 数据规模增长 | 单机磁盘、内存和 CPU 有限 | 分布式存储、分片 |
| 并发量增长 | 锁竞争、资源争用 | MVCC、并行执行、分布式架构 |
| 查询复杂度增长 | 传统索引难以覆盖复杂查询 | 多种索引、优化器、专用查询引擎 |
| 数据结构多样化 | 表结构不适合所有数据 | 文档、图、键值、时序、向量 |
| 可用性要求提高 | 单机故障导致服务中断 | 复制、故障转移、共识协议 |
| 分析需求增长 | OLTP 与复杂分析争夺资源 | OLAP、列式存储、数据仓库、Lakehouse |

## 2.3 现代数据库生态的整体划分

**现代数据系统不是由一种数据库包办所有事情，而是由不同职责的存储与计算系统组合而成。**

```mermaid
flowchart TB
    A[业务应用 / 数据分析 / AI 应用]
    A --> B[交易数据库<br/>MySQL / PostgreSQL / Oracle]
    A --> C[缓存与键值存储<br/>Redis / DynamoDB]
    A --> D[分析数据库<br/>ClickHouse / Snowflake / BigQuery]
    A --> E[搜索与向量数据库<br/>Elasticsearch / Milvus]
    A --> F[图与时序数据库<br/>Neo4j / TimescaleDB]
    A --> G[分布式 SQL<br/>TiDB / OceanBase / Spanner]
    B --> H[数据基础设施层]
    C --> H
    D --> H
    E --> H
    F --> H
    G --> H
    H[对象存储 / 消息系统 / 数据管道 / 元数据 / 治理 / 备份]
```

图中各类系统可以相互协作，但不意味着所有系统都必须同时引入。数据库选型必须从真实业务需求出发。

---

# 3. 顶层知识架构

建议将整个专题划分为 **8 个一级研究模块**。它们不是按照产品品牌划分，而是按照研究对象和技术问题划分。

## 3.1 八大研究模块

| 编号 | 一级模块 | 核心研究问题 | 研究成果 |
|---|---|---|---|
| 01 | 数据库基础理论 | 数据库为什么产生？需要满足什么基本要求？ | 数据库基本理论体系 |
| 02 | 数据模型与查询语言 | 数据如何抽象、组织和查询？ | 数据模型与 SQL 原理 |
| 03 | 数据库内部架构 | SQL 如何转化为实际操作？DBMS 如何组织内部组件？ | DBMS 内部架构图 |
| 04 | 存储引擎与索引 | 数据如何落盘、缓存、定位和读取？ | 存储引擎原理体系 |
| 05 | 事务与并发控制 | 并发请求如何保证数据正确？故障后如何恢复？ | 事务与恢复机制体系 |
| 06 | 分布式数据库架构 | 数据如何跨机器存储、复制和协调？ | 分布式架构体系 |
| 07 | 主流数据库类型与产品 | 不同数据库解决什么问题？技术取舍是什么？ | 产品对比矩阵 |
| 08 | 数据库工程与应用 | 如何选择、设计、部署和治理数据库？ | 选型及架构实践体系 |

```mermaid
flowchart TB
    A[市场主流数据库研究体系]
    A --> B[01 数据库基础理论]
    A --> C[02 数据模型与查询语言]
    A --> D[03 数据库内部架构]
    A --> E[04 存储引擎与索引]
    A --> F[05 事务与并发控制]
    A --> G[06 分布式数据库架构]
    A --> H[07 主流数据库类型与产品]
    A --> I[08 数据库工程与应用]
    B --> J[理论认知]
    C --> J
    D --> K[内部实现]
    E --> K
    F --> K
    G --> L[分布式系统]
    H --> M[产品比较]
    I --> N[业务实践与选型]
```

## 3.2 纵向关系：从理论到实现再到应用

```text
基础理论
   ↓
数据模型与查询语言
   ↓
DBMS 内部架构
   ↓
存储、索引、事务机制
   ↓
分布式架构
   ↓
数据库产品
   ↓
业务应用与工程实践
```

## 3.3 横向关系：不同产品共享底层技术，但有不同侧重点

- MySQL、PostgreSQL、Oracle 都涉及关系模型、SQL、索引和事务。
- TiDB、OceanBase 在关系模型基础上进一步引入分布式存储、复制与事务协调。
- Cassandra 使用分区、复制和 LSM-Tree 等机制实现大规模分布式存储。
- ClickHouse 使用列式数据布局和面向分析的执行方式。
- Milvus 将向量索引与分布式数据管理相结合。

所以，学习某个数据库产品时，应先掌握它背后的通用理论，再研究这个产品的具体实现。

---

# 4. 一级、二级、三级知识模块详解

## 4.1 模块一：数据库基础理论

**研究目标：理解数据库存在的根本原因，以及数据库系统需要满足的基本要求。**

| 二级模块 | 三级知识点 | 具体研究问题 |
|---|---|---|
| 1.1 数据管理的发展 | 文件管理、层次模型、网状模型、关系模型 | 为什么文件系统逐渐无法满足复杂数据管理需求？ |
| 1.2 DBMS 基本概念 | Database、DBMS、Schema、Instance、Metadata | 数据库与数据库管理系统有什么区别？ |
| 1.3 数据独立性 | 物理独立性、逻辑独立性、数据抽象 | 为什么改变存储方式不应影响应用程序？ |
| 1.4 数据库基本性质 | ACID、数据完整性、约束 | 数据库如何保证数据正确性？ |
| 1.5 数据库分类体系 | 关系型、NoSQL、分布式 SQL、分析型 | 分类的依据是什么？ |
| 1.6 负载特征 | OLTP、OLAP、HTAP、读写比例 | 不同业务负载如何影响数据库架构？ |
| 1.7 数据库评价体系 | 延迟、吞吐量、可用性、持久性、成本 | 如何客观评价不同数据库？ |

**重点研究问题：**

- 数据库和普通文件存储的本质区别是什么？
- 为什么需要 DBMS，而不是由业务程序直接操作磁盘？
- 为什么数据独立性如此重要？
- 数据库的 ACID 是否意味着任何情况下都不会丢失数据？
- OLTP 与 OLAP 为什么会发展出不同的存储架构？

## 4.2 模块二：数据模型与查询语言

**研究目标：理解数据库如何对现实世界进行数据抽象，以及如何表达数据访问需求。**

| 二级模块 | 三级知识点 | 具体研究问题 |
|---|---|---|
| 2.1 关系模型 | Relation、Tuple、Attribute、Domain | 什么是关系？关系模型如何表达实体？ |
| 2.2 数据建模 | ER 模型、实体、属性、关系、基数 | 如何将业务领域映射为数据库结构？ |
| 2.3 范式理论 | 1NF、2NF、3NF、BCNF、函数依赖 | 为什么要消除数据冗余？ |
| 2.4 SQL 体系 | DDL、DML、DQL、DCL、TCL | SQL 如何表达数据操作？ |
| 2.5 关系代数 | Selection、Projection、Join、Union、Difference | SQL 背后有什么数学基础？ |
| 2.6 NoSQL 数据模型 | Key-Value、Document、Wide-Column、Graph | 不同模型对应什么访问场景？ |
| 2.7 半结构化数据 | JSON、BSON、Schema-less、Schema Evolution | 灵活结构如何管理数据一致性？ |
| 2.8 查询表达与接口 | SQL、Cypher、Redis Commands、API | 不同数据库为什么具有不同查询接口？ |

关系模型与 NoSQL 并不是先进与落后的关系，而是不同数据组织方式之间的取舍。

关系模型适合表达复杂实体之间的关联，并通过约束和事务维护数据一致性。文档模型更适合将具有整体读取需求的相关数据组织到一个文档中。图模型则将关系本身作为核心查询对象。

代表性成果：E. F. Codd 于 1970 年发表的关系模型论文，是现代关系型数据库的理论起点。

- 论文：<https://research.ibm.com/publications/a-relational-model-of-data-for-large-shared-data-banks>

## 4.3 模块三：数据库内部架构

**研究目标：深入理解数据库管理系统的内部组成，以及一条查询在数据库内部经历的完整过程。**

| 二级模块 | 三级知识点 | 具体研究问题 |
|---|---|---|
| 3.1 系统整体架构 | Client、Server、DBMS、Storage Engine | 数据库内部组件如何协作？ |
| 3.2 连接管理 | Connection、Session、Connection Pool | 数据库如何处理大量客户端连接？ |
| 3.3 SQL 解析 | Lexer、Parser、AST | SQL 如何被转化为内部结构？ |
| 3.4 语义分析 | Schema、类型检查、权限检查 | 如何判断 SQL 是否合法？ |
| 3.5 查询优化 | 逻辑计划、物理计划、Cost Model | 为什么同一个 SQL 可以有多种执行方式？ |
| 3.6 查询执行 | Volcano Model、Pipeline、Operator | 数据库如何实际执行查询计划？ |
| 3.7 系统目录 | Catalog、Metadata、Statistics | 数据库如何管理自己的结构信息？ |
| 3.8 内存管理 | Buffer Pool、Memory Context、Cache | 内存如何帮助提升数据访问效率？ |
| 3.9 插件与扩展 | Extension、Function、Procedure、Plugin | 数据库的功能如何扩展？ |

最重要的问题：一条 SQL 从接收到返回结果要经过什么过程？

```sql
SELECT *
FROM orders
WHERE user_id = 10001
  AND status = 'PAID';
```

```mermaid
flowchart TB
    A[接收 SQL] --> B[SQL 解析]
    B --> C[语义检查]
    C --> D[查询优化]
    D --> E[生成执行计划]
    E --> F[定位索引和数据页]
    F --> G[读取数据]
    G --> H[执行过滤与其他算子]
    H --> I[返回结果]
```

重点研究方向：

1. 查询优化器如何决定使用索引还是全表扫描？
2. 查询执行器如何将复杂 SQL 拆分为多个执行算子？
3. 数据库如何根据统计信息估算不同执行计划的成本？

PostgreSQL 官方文档提供了查询计划、索引与执行机制的系统性材料，适合作为实践参照：<https://www.postgresql.org/docs/current/>

## 4.4 模块四：存储引擎与索引

**研究目标：理解数据如何在内存和磁盘之间组织、持久化以及快速查找。**

| 二级模块 | 三级知识点 | 具体研究问题 |
|---|---|---|
| 4.1 计算机存储基础 | RAM、SSD、HDD、IOPS、Sequential I/O | 为什么随机读写与顺序读写的成本不同？ |
| 4.2 数据页组织 | Page、Block、Record、Tuple、Heap | 数据库如何管理磁盘空间？ |
| 4.3 行式存储 | Row Store、Heap、Clustered Index | 为什么交易型数据库普遍重视行访问？ |
| 4.4 列式存储 | Column Store、Column Compression、Vectorized Execution | 为什么分析型数据库倾向于按列读取？ |
| 4.5 B-Tree 家族 | B-Tree、B+Tree、节点分裂、合并 | 如何减少磁盘查找次数？ |
| 4.6 Hash Index | Hash Function、Collision、Bucket | 哈希索引适合什么查询？ |
| 4.7 LSM-Tree | MemTable、SSTable、WAL、Compaction | 如何优化高频写入？ |
| 4.8 倒排索引 | Token、Posting List、Inverted Index | 搜索引擎如何快速查找文本？ |
| 4.9 特殊索引 | Bitmap、Spatial、BRIN、GIN、GiST、HNSW | 不同索引如何适配特殊查询？ |
| 4.10 缓存机制 | Buffer Pool、Page Cache、Cache Hit、Eviction | 如何降低磁盘访问次数？ |
| 4.11 压缩机制 | Dictionary、Run-Length、Delta、ZSTD | 压缩如何影响存储与计算效率？ |
| 4.12 数据整理 | Compaction、Vacuum、Checkpoint | 为什么数据库需要后台整理数据？ |

### B+Tree

通过多层树状结构减少查找数据需要的磁盘访问次数，适合点查和范围查询。代表性使用场景：MySQL InnoDB、PostgreSQL 的 B-tree 索引。

### LSM-Tree

将写入先组织在内存结构中，再批量刷入磁盘，利用合并操作降低随机写入的开销。适合写入量较大、能够接受一定读放大和后台整理成本的场景。代表性使用场景：RocksDB、Cassandra，以及部分其他存储系统。

这两种结构代表了数据库存储设计中最重要的一组权衡：**B-Tree 倾向于维护有序的磁盘索引结构；LSM-Tree 倾向于通过批量写入和合并降低写入成本。**

经典论文：<https://dsf.berkeley.edu/cs286/papers/lsm-acta1996.pdf>

另外，一定要将以下三个概念分开：

- 行式与列式：描述数据布局。
- B+Tree 与 LSM-Tree：描述存储与索引组织思路。
- OLTP 与 OLAP：描述工作负载类型。

它们相关，但不属于同一个分类维度。

## 4.5 模块五：事务与并发控制

**研究目标：理解多个用户同时访问和修改数据时，数据库如何维护正确性。**

| 二级模块 | 三级知识点 | 具体研究问题 |
|---|---|---|
| 5.1 事务基础 | Transaction、ACID、Commit、Rollback | 为什么需要事务？ |
| 5.2 隔离级别 | Read Uncommitted、Read Committed、Repeatable Read、Serializable | 不同隔离级别解决哪些问题？ |
| 5.3 并发异常 | Dirty Read、Non-repeatable Read、Phantom Read、Write Skew | 并发执行可能产生什么错误？ |
| 5.4 锁机制 | Shared Lock、Exclusive Lock、Row Lock、Gap Lock | 如何控制并发修改？ |
| 5.5 MVCC | Snapshot、Version Chain、Visibility | 如何降低读写之间的阻塞？ |
| 5.6 乐观并发控制 | OCC、Validation、Conflict Detection | 如何处理低冲突并发？ |
| 5.7 悲观并发控制 | Pessimistic Locking、2PL | 如何通过提前加锁保证安全？ |
| 5.8 日志系统 | WAL、Redo Log、Undo Log | 如何保证提交与恢复能力？ |
| 5.9 故障恢复 | Checkpoint、Crash Recovery、Redo、Undo | 数据库崩溃后如何恢复？ |
| 5.10 分布式事务 | 2PC、3PC、Distributed Commit | 跨节点事务如何处理？ |

事务机制的逻辑关系：

```mermaid
flowchart TD
    A[事务] --> B[原子性]
    A --> C[一致性]
    A --> D[隔离性]
    A --> E[持久性]
    B --> F[Undo / Rollback]
    C --> G[约束 / 业务规则]
    D --> H[Lock / MVCC / Isolation Level]
    E --> I[WAL / Redo / Recovery]
```

需要注意：Undo、Redo 与 MVCC 的具体实现因数据库而异，并不是所有数据库都使用完全相同的日志和版本管理机制。

## 4.6 模块六：分布式数据库架构

**研究目标：理解数据库如何从单机扩展到多节点，如何处理节点故障、网络分区和跨节点事务。**

| 二级模块 | 三级知识点 | 具体研究问题 |
|---|---|---|
| 6.1 分布式基础 | Node、Cluster、Network、Failure Model | 为什么分布式系统无法避免部分节点故障？ |
| 6.2 扩展模型 | Vertical Scaling、Horizontal Scaling | 垂直扩展与水平扩展有什么差别？ |
| 6.3 架构模式 | Shared-Nothing、Shared-Disk、Shared-Storage | 不同架构如何协调计算和存储？ |
| 6.4 数据分片 | Sharding、Range Partitioning、Hash Partitioning | 如何将数据分布到多个节点？ |
| 6.5 一致性哈希 | Consistent Hashing、Virtual Nodes | 如何减少扩容时的数据迁移？ |
| 6.6 数据复制 | Primary-Replica、Multi-Leader、Leaderless | 如何提高可用性？ |
| 6.7 共识协议 | Paxos、Raft、Quorum | 如何保证多个节点对操作顺序达成一致？ |
| 6.8 一致性模型 | Strong Consistency、Eventual Consistency、Linearizability | 不同一致性承诺意味着什么？ |
| 6.9 分布式事务 | 2PC、Consensus-backed Commit、Distributed MVCC | 多个节点之间如何保证事务正确性？ |
| 6.10 故障与容灾 | Failover、Split Brain、Recovery、Replication Lag | 网络中断和节点故障如何影响服务？ |
| 6.11 数据迁移 | Rebalancing、Repartition、Online Migration | 如何在业务运行时调整集群？ |
| 6.12 分布式查询 | Distributed Join、Data Locality、Exchange | 如何高效执行跨节点查询？ |

三个重要研究主题：

- CAP 定理与实际一致性设计。
- Raft / Paxos 与分布式复制。
- 分布式 SQL 与 NewSQL 的架构实现。

## 4.7 模块七：主流数据库类型与产品

**研究目标：建立完整的产品分类体系，理解不同类型数据库的核心应用场景和内部技术框架。**

| 二级模块 | 三级知识点 | 代表产品 |
|---|---|---|
| 7.1 关系型数据库 | 通用关系型、企业级 RDBMS、嵌入式 RDBMS | MySQL、PostgreSQL、Oracle、SQL Server、SQLite |
| 7.2 分布式 SQL | 分布式关系型、NewSQL、云原生数据库 | Google Spanner、TiDB、OceanBase、CockroachDB、YugabyteDB |
| 7.3 键值数据库 | 内存键值、托管键值存储 | Redis、Amazon DynamoDB |
| 7.4 文档数据库 | JSON/BSON 文档存储 | MongoDB |
| 7.5 宽列数据库 | Column Family、分布式宽列存储 | Cassandra、HBase、Google Bigtable |
| 7.6 分析型数据库 | 列式 OLAP、MPP、云数据仓库 | ClickHouse、Snowflake、BigQuery、Redshift、Doris |
| 7.7 搜索引擎 | 全文检索、倒排索引、分布式搜索 | Elasticsearch、OpenSearch |
| 7.8 图数据库 | Property Graph、Graph Query | Neo4j、NebulaGraph |
| 7.9 时序数据库 | 时间分区、压缩、时间窗口查询 | InfluxDB、TimescaleDB、VictoriaMetrics |
| 7.10 向量数据库 | ANN、HNSW、IVF、向量检索 | Milvus、Qdrant、Weaviate、pgvector |
| 7.11 嵌入式分析数据库 | In-process OLAP、列式向量化计算 | DuckDB |

特别强调两个容易混淆的地方：

1. 宽列数据库（Wide-Column Database）不等于列式分析数据库（Columnar Database）。Cassandra 与 ClickHouse 的数据组织目标、查询模型和底层机制有显著不同。
2. DuckDB 与 SQLite 都可以嵌入应用程序，但它们的典型优化目标不同：SQLite 更侧重通用嵌入式事务数据库，DuckDB 更侧重嵌入式分析查询。

- SQLite：<https://www.sqlite.org/arch.html>
- DuckDB：<https://duckdb.org/docs/stable/internals/overview.html>

## 4.8 模块八：数据库工程与应用

**研究目标：将数据库原理转换为实际系统设计、技术选型和工程能力。**

| 二级模块 | 三级知识点 | 具体研究问题 |
|---|---|---|
| 8.1 数据库设计 | ERD、Schema、Normalization、Denormalization | 如何根据业务设计数据结构？ |
| 8.2 性能优化 | SQL Tuning、Index Tuning、Query Plan | 如何识别数据库性能瓶颈？ |
| 8.3 容量规划 | QPS、TPS、IOPS、Storage、Working Set | 如何估算数据库资源？ |
| 8.4 高可用 | HA、Failover、Replication | 如何避免单点故障？ |
| 8.5 备份恢复 | Full Backup、Incremental Backup、PITR | 如何恢复历史数据？ |
| 8.6 安全管理 | Authentication、Authorization、Encryption、Audit | 如何保护数据库？ |
| 8.7 数据迁移 | CDC、ETL、Schema Migration | 如何在不影响业务的情况下迁移？ |
| 8.8 监控运维 | Metrics、Logs、Tracing、Slow Query | 如何维护数据库稳定性？ |
| 8.9 数据架构 | Polyglot Persistence、CQRS、Data Warehouse | 如何组合多种数据库？ |
| 8.10 云数据库 | Managed DB、Serverless、Storage-Compute Separation | 云平台如何改变数据库运维方式？ |

---

# 5. 核心概念、理论和原理

这一部分是整个研究专题最重要的理论基础。建议不要直接按照数据库产品学习，而是建立以下五组底层理论。

## 5.1 第一组：数据组织理论

研究问题：计算机如何将现实世界中的信息转换为可以存储、查询和管理的数据结构？

| 理论 / 概念 | 核心含义 | 需要掌握的程度 |
|---|---|---|
| 关系模型 | 使用关系表达数据 | 必须掌握 |
| 关系代数 | 使用数学运算表达查询 | 必须掌握 |
| 关系演算 | 基于逻辑表达数据查询 | 理解 |
| 数据库范式 | 降低冗余、维护数据一致性 | 必须掌握 |
| ER 模型 | 描述实体和实体之间的关系 | 必须掌握 |
| ACID | 定义事务的基本保证 | 必须掌握 |
| CAP | 分布式系统在网络分区条件下的一致性与可用性限制 | 必须掌握 |
| 数据独立性 | 将逻辑数据模型与物理存储解耦 | 必须掌握 |

关系模型是最重要的理论起点。Codd 的核心思想是：应用程序不应该依赖数据实际存储在磁盘上的方式，而应该通过抽象的数据模型来管理数据。这直接推动了 SQL、关系代数和查询优化器的发展。

## 5.2 第二组：存储与查询理论

研究问题：如何降低数据存储、定位和查询的成本？

| 核心理论 | 解决的问题 | 核心机制 |
|---|---|---|
| B-Tree / B+Tree | 磁盘数据的高效查找 | 多层有序索引 |
| Hash Index | 等值查询 | 哈希映射 |
| LSM-Tree | 高写入压力 | 内存写入、批量刷盘、合并 |
| Buffer Pool | 减少磁盘访问 | 页面缓存与替换 |
| Columnar Storage | 大规模分析查询 | 按列组织、压缩和批量执行 |
| Inverted Index | 全文检索 | 词项到文档的反向映射 |
| Cost-Based Optimization | 选择高效查询计划 | 统计信息与成本估算 |
| Vectorized Execution | 提高分析执行效率 | 批量处理数据向量 |

### B+Tree 与 LSM-Tree

| 维度 | B+Tree | LSM-Tree |
|---|---|---|
| 核心思想 | 维护有序树结构 | 延迟和批量处理写入 |
| 写入 | 可能涉及页面随机修改 | 先写内存，再顺序刷盘 |
| 读取 | 通常较适合点查与范围查找 | 可能需要查询多个层次或文件 |
| 整理成本 | 页面分裂、合并等 | Compaction |
| 典型系统 | MySQL InnoDB、PostgreSQL 索引 | RocksDB、Cassandra |

不能简单认为 LSM 一定比 B+Tree 快。真实性能取决于读写比例、数据规模、缓存命中、后台合并和硬件条件。

### 行存储与列存储

| 维度 | 行存储 | 列存储 |
|---|---|---|
| 数据组织 | 同一行的字段放在一起 | 同一列的数据组织在一起 |
| 优势 | 读取和更新完整记录 | 批量分析部分字段 |
| 适合 | OLTP | OLAP |
| 常见优化 | B+Tree、事务、索引 | 压缩、向量化、分区裁剪 |
| 代表 | MySQL InnoDB | ClickHouse |

实际数据库也可能同时采用多种数据组织技术，不能仅凭产品名称判断具体物理布局。

## 5.3 第三组：事务与一致性理论

研究问题：多个用户同时操作数据库时，如何确保数据正确？

### ACID

- Atomicity：原子性。
- Consistency：一致性。
- Isolation：隔离性。
- Durability：持久性。

### 并发控制

主要包括：

- Two-Phase Locking（2PL）。
- Multi-Version Concurrency Control（MVCC）。
- Optimistic Concurrency Control（OCC）。
- Serializable Snapshot Isolation（SSI）。

### 数据库隔离问题

需要理解：

- Dirty Read。
- Non-repeatable Read。
- Phantom Read。
- Lost Update。
- Write Skew。

### 日志与故障恢复

重点掌握：

- Write-Ahead Logging（WAL）。
- Redo Log。
- Undo Log。
- Checkpoint。
- Crash Recovery。
- Point-in-Time Recovery（PITR）。

以 MySQL InnoDB 为例：Redo Log 主要用于崩溃恢复，Undo Log 保存撤销操作所需的信息，也与一致性读相关。Buffer Pool 则负责缓存表和索引页，减少磁盘访问。

- InnoDB 文档：<https://dev.mysql.com/doc/refman/8.4/en/innodb-storage-engine.html>
- InnoDB 事务模型：<https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-model.html>
- InnoDB 日志：<https://dev.mysql.com/doc/refman/8.4/en/innodb-redo-log.html>

PostgreSQL 采用 MVCC 管理并发访问，并通过 WAL 支持故障恢复。这是比较两个关系型数据库实现差异的一个很好切入点。

- PostgreSQL MVCC：<https://www.postgresql.org/docs/current/mvcc-intro.html>
- PostgreSQL WAL：<https://www.postgresql.org/docs/current/wal-intro.html>

## 5.4 第四组：分布式系统理论

研究问题：如何让多台机器协同管理同一套数据？

| 理论 / 协议 | 主要作用 | 研究重点 |
|---|---|---|
| CAP 定理 | 分布式一致性与可用性的理论约束 | 网络分区时的取舍 |
| PACELC | 描述分区与正常运行时的延迟、一致性取舍 | 延迟与一致性的权衡 |
| Paxos | 分布式共识 | 多副本如何达成一致 |
| Raft | 可理解性较强的复制日志共识算法 | 选主、日志复制、安全性 |
| Consistent Hashing | 分布式数据分布 | 减少节点变化带来的数据迁移 |
| Quorum | 副本读写协调 | N、R、W 的关系 |
| Two-Phase Commit | 分布式事务协调 | Prepare、Commit、故障处理 |
| MVCC | 多版本事务管理 | 分布式快照和并发控制 |

CAP 定理不是说所有数据库永远只能选择 C、A、P 中的两个。更准确地说：当发生网络分区时，分布式系统无法同时保证严格的一致性和可用性；系统必须针对请求作出取舍。

还要区分 CAP 中的一致性与日常所说的数据最终一致性等概念，不能混用。PACELC 则进一步提醒我们：即使没有网络分区，延迟与一致性之间也可能存在权衡。

## 5.5 第五组：数据库架构与工作负载理论

研究问题：为什么不同业务需要不同数据库架构？

| 理论 / 模型 | 核心含义 | 应用 |
|---|---|---|
| OLTP | 在线事务处理 | 订单、用户、支付 |
| OLAP | 在线分析处理 | 数据统计、经营分析 |
| HTAP | 事务处理和分析处理融合 | 近实时业务分析 |
| MPP | 大规模并行处理 | 大规模 SQL 分析 |
| Shared-Nothing | 节点拥有独立计算和存储资源 | 分布式数据库 |
| Shared-Storage | 多计算节点访问共享存储 | 云数据库架构 |
| Storage-Compute Separation | 存储和计算独立扩缩容 | 云数据仓库 |
| Lakehouse | 在数据湖上增加表管理与事务等能力 | 大数据分析 |

现代云数据库越来越多地使用计算与存储分离架构。例如，Snowflake 将数据库存储、计算和云服务分层；BigQuery 也采用独立的存储和计算层。

- Snowflake 架构：<https://docs.snowflake.com/en/user-guide/intro-key-concepts>
- BigQuery 架构：<https://cloud.google.com/bigquery/docs/introduction>

## 5.6 基础事实、理论、方法和工程经验的区分

建议在自己的知识库中严格采用以下分类：

| 知识性质 | 示例 | 如何记录 |
|---|---|---|
| 基础事实 | MySQL InnoDB 使用 Buffer Pool | 记录官方文档与版本 |
| 概念 | MVCC、B+Tree、LSM-Tree | 给出严格定义 |
| 理论 | CAP、关系模型 | 记录适用假设和边界 |
| 算法 | Raft、Paxos、HNSW | 记录算法步骤和复杂度 |
| 实现 | PostgreSQL 的 MVCC 实现 | 记录源码与官方实现文档 |
| 经验结论 | 某种索引在特定负载下效果更好 | 记录实验环境与数据 |
| 工程观点 | 生产系统应优先使用一种主存储 | 标明这是架构建议而非定理 |

这一划分可以避免将厂商宣传、社区经验和学术理论混为一谈。

---

# 6. 知识模块之间的逻辑关系

这是本专题需要反复研究的重点。建议提炼出六条逻辑主线。

## 6.1 主线一：数据模型 → 查询语言 → 查询执行

```mermaid
flowchart TB
    A[现实世界的业务对象] --> B[数据建模]
    B --> C[关系模型 / 文档模型 / 图模型]
    C --> D[查询语言]
    D --> E[关系代数 / 查询表达]
    E --> F[SQL 解析]
    F --> G[查询优化器]
    G --> H[执行计划]
    H --> I[存储引擎]
```

为什么存在这条关系？因为数据库必须先定义如何表示数据，才能设计描述数据访问的语言，接着才可能将用户需求转换成计算机可以执行的指令。

例如：

- 关系模型决定了如何表达表之间的关系。
- SQL 负责表达查询需求。
- 关系代数提供查询操作的数学基础。
- 查询优化器负责选择具体的执行方案。

这条主线解释了为什么研究数据库不能只学习 SQL 语法。

## 6.2 主线二：数据存储 → 索引 → 查询性能

```mermaid
flowchart TB
    A[磁盘与内存的物理限制] --> B[数据页组织]
    B --> C[数据存储结构]
    C --> D[索引结构]
    D --> E[查询定位]
    E --> F[数据读取]
    F --> G[查询执行性能]
```

关系：

- 磁盘随机 I/O 成本推动了 B+Tree 等索引结构的发展。
- 大规模写入需求推动了 LSM-Tree 的使用。
- 分析场景大量读取少量字段，促进了列式存储。
- 全文检索需要将词项与文档关联，推动了倒排索引。
- 向量检索需要处理高维空间的近邻搜索，催生了 HNSW 等 ANN 索引。

可以通过同一批数据建立多个索引，测试不同查询条件下的性能，理解索引背后的物理意义。

## 6.3 主线三：并发访问 → 事务 → 一致性 → 故障恢复

```mermaid
flowchart TB
    A[多个客户端并发访问] --> B[数据冲突]
    B --> C[锁 / MVCC]
    C --> D[事务隔离]
    D --> E[ACID]
    E --> F[WAL / Redo / Undo]
    F --> G[故障恢复]
    G --> H[数据可靠性]
```

需要注意：这条链条中各个机制承担不同职责。

- 锁与 MVCC 解决并发访问和可见性问题。
- ACID 描述事务保证。
- 日志机制支持持久化和恢复。
- 检查点与恢复流程帮助系统在故障后回到有效状态。

事务不是单纯的 SQL 语法问题，而是数据库并发控制与恢复机制的综合体现。

## 6.4 主线四：单机性能瓶颈 → 分布式架构 → 一致性与容错

```mermaid
flowchart TB
    A[单机资源上限] --> B[垂直扩展]
    B --> C[水平扩展需求]
    C --> D[数据分片]
    D --> E[多节点复制]
    E --> F[共识与故障检测]
    F --> G[分布式事务]
    G --> H[分布式数据库]
```

一旦数据分布在多台机器上，原来单机系统中相对简单的问题就会变复杂。例如：

- 数据存在多个副本，如何知道哪个副本的数据是最新的？
- 一个事务需要更新两个分片，如何保证原子性？
- 网络中断后，如何避免两个节点同时认为自己是主节点？
- 扩容时，如何迁移数据又不影响业务？

这些问题推动了 Paxos、Raft、Quorum、2PC 等技术的发展。

## 6.5 主线五：业务负载 → 数据库类型 → 产品技术选择

这是研究市场主流数据库最直接的一条主线。

| 业务需求 | 核心技术需求 | 候选数据库类型 |
|---|---|---|
| 订单交易 | ACID、关系约束、并发更新 | 关系型数据库 |
| 用户登录、Session | 低延迟 Key 查询 | Redis |
| 商品和复杂 JSON 对象 | 灵活文档结构 | MongoDB |
| 海量事件写入 | 高吞吐、分布式分区 | Cassandra |
| 数据报表 | 批量扫描、聚合计算 | ClickHouse / Snowflake |
| 全文搜索 | 倒排索引、相关性排序 | Elasticsearch |
| 关系网络分析 | 图遍历、关系查询 | Neo4j |
| 时序监控 | 时间分区、压缩、窗口查询 | TimescaleDB / InfluxDB |
| RAG 语义检索 | 向量索引、近似近邻搜索 | Milvus / pgvector |
| 跨地域强一致事务 | 共识、复制、分布式事务 | Spanner 等分布式 SQL |

这里不能仅凭业务名称决定数据库。例如，聊天产品的消息记录既可以放在关系型数据库，也可以使用宽列数据库。最终取决于数据量、查询模式、保留策略、事务要求、扩展方式和团队的运维能力。

## 6.6 主线六：数据库产品 → 技术实现 → 架构差异

| 产品 | 重点研究的内部机制 | 对应知识模块 |
|---|---|---|
| MySQL InnoDB | B+Tree、Buffer Pool、Redo/Undo、MVCC | 03、04、05 |
| PostgreSQL | MVCC、WAL、查询优化器、索引体系 | 03、04、05 |
| Redis | 内存数据结构、持久化、复制 | 04、06、07 |
| MongoDB | BSON 文档模型、复制集、分片 | 02、05、06 |
| Cassandra | LSM、Gossip、分区、可调一致性 | 04、06 |
| ClickHouse | 列式存储、MergeTree、稀疏索引 | 04、07 |
| TiDB | SQL 层、TiKV、Raft、分布式事务 | 03、05、06 |
| OceanBase | Shared-Nothing、LSM、Paxos、多租户 | 04、06 |
| Elasticsearch | 倒排索引、Lucene、分片 | 04、07 |
| Neo4j | 属性图模型、图遍历 | 02、07 |
| Milvus | 向量索引、ANN、分布式检索 | 04、06、07 |
| Snowflake | 存储与计算分离、MPP | 06、07 |

这个矩阵是后续建立产品知识库的重要基础。

## 6.7 不同数据库技术之间的互补与冲突

不能将不同数据库简单理解为替代关系。

| 技术组合 | 关系 | 需要解决的问题 |
|---|---|---|
| MySQL + Redis | 互补 | 缓存一致性和失效策略 |
| MySQL + Elasticsearch | 互补 | 数据同步、索引延迟 |
| MySQL + ClickHouse | 互补 | 业务数据向分析数据的传输 |
| PostgreSQL + pgvector | 融合 | 事务数据与向量检索的资源竞争 |
| Cassandra + Spark | 互补 | 在线存储与离线分析 |
| Iceberg + Trino | 互补 | 表格式管理与查询执行 |
| 多个关系型数据库 | 可能互补，也可能重复 | 数据同步和维护成本 |

尤其需要研究 **Polyglot Persistence（多语言持久化）**。它的思想是：不同数据使用最适合的数据库管理，而不是强制所有数据存放在同一个系统。

但代价是：

- 数据同步更加复杂。
- 需要面对跨系统一致性。
- 运维和监控体系更复杂。
- 工程人员需要掌握多种数据库。
- 多套存储会增加资源和维护成本。

因此，多数据库架构应该有明确的业务收益，而不应为了技术多样性而引入。

---

# 7. 经典案例及其理论价值

选择八个具有代表性的案例，重点关注设计思想和技术取舍，而不只是了解产品功能。

## 7.1 MySQL InnoDB：传统关系型交易数据库

**研究重点：** 事务型数据库如何平衡读写性能和数据可靠性。

**代表技术：** B+Tree、Buffer Pool、MVCC、Redo Log、Undo Log。

**解决的问题：** 订单、用户、商品库存等业务需要可靠的关系型数据管理。

**设计思想：**

- 通过聚簇索引组织数据。
- 通过 Buffer Pool 降低磁盘访问。
- 通过锁与 MVCC 管理并发访问。
- 通过日志和恢复机制保障数据库可靠性。

**可迁移经验：** 数据库性能优化不能只看 SQL 本身，还需要理解索引、内存、磁盘和事务之间的联系。

**局限与失败风险：**

- 索引越多，写入和维护成本越高。
- 长事务可能导致版本清理和资源管理问题。
- 单机资源存在上限。
- 复杂查询需要谨慎评估执行计划。

官方资料：<https://dev.mysql.com/doc/refman/8.4/en/innodb-storage-engine.html>

## 7.2 PostgreSQL：通用数据库与扩展体系

**研究重点：** 如何通过通用关系型架构和扩展机制支持广泛的数据处理需求。

**代表技术：** MVCC、WAL、索引扩展、查询优化器、扩展机制。

**解决的问题：** 提供通用关系型数据库能力，同时支持复杂查询和丰富的数据类型。

**设计思想：**

- 使用 MVCC 管理并发访问。
- 使用 WAL 支持恢复。
- 通过多种索引类型适应不同查询条件。
- 提供扩展机制，便于增加专门的数据处理能力。

PostgreSQL 支持 B-tree、Hash、GiST、SP-GiST、GIN、BRIN 等索引类型，各类索引面向不同查询模式。

**可迁移经验：** 一个通用关系型数据库可以通过可扩展架构支持空间、全文和向量等专门的数据处理需求。

**局限与失败风险：**

- 扩展丰富不意味着所有场景都优于专用数据库。
- 索引和参数调优仍然需要理解具体工作负载。
- MVCC 版本清理需要合理维护。

官方资料：<https://www.postgresql.org/docs/current/>

## 7.3 Amazon Dynamo：高可用分布式存储的经典案例

**研究重点：** 如何构建一个面对大规模机器故障仍具有高可用性的分布式数据系统。

**代表技术：** Consistent Hashing、Replication、Quorum、Vector Clock。

**解决的问题：** Amazon 电商系统需要管理购物车、用户偏好等数据。这些场景特别重视持续可用和高并发访问。

**设计思想：**

- 使用一致性哈希进行数据分区。
- 使用多副本提高容错能力。
- 通过版本信息处理副本冲突。
- 在特定故障场景下接受一定程度的一致性让步。

**可迁移经验：** 数据库架构必须根据业务对可用性与一致性的真实要求进行设计。

**局限与失败风险：**

- 应用可能需要处理冲突。
- 数据版本管理增加复杂度。
- 它的设计并不适合所有需要复杂关系查询和强事务的应用。

论文：<https://assets.amazon.science/ac/1d/eb50c4064c538c8ac440ce6a1d91/dynamo-amazons-highly-available-key-value-store.pdf>

## 7.4 Google Bigtable：分布式宽列数据库

**研究重点：** 如何管理大规模结构化数据，并在大量机器上扩展。

**代表技术：** Tablet、Column Family、SSTable、分布式数据管理。

**解决的问题：** Google 需要为搜索索引、地图和其他大规模业务管理海量结构化数据。

**设计思想：**

- 使用稀疏、分布式的多维有序映射模型。
- 根据数据范围划分 Tablet。
- 将数据组织到可扩展的存储结构中。
- 通过底层文件系统和分布式服务管理大规模数据。

**可迁移经验：** 当查询模式能够明确预测时，可以根据访问方式设计数据组织和分区策略。

**局限与失败风险：**

- 不适合直接套用复杂关系型数据建模方式。
- 查询模型会影响数据结构设计。
- 对关系型关联和任意 JOIN 的支持方式不同于通用 RDBMS。

论文：<https://research.google/pubs/bigtable-a-distributed-storage-system-for-structured-data/>

## 7.5 Google Spanner：全球分布式关系型数据库

**研究重点：** 如何在全球分布式环境中支持严格事务一致性。

**代表技术：** Paxos、MVCC、TrueTime、分布式事务。

**解决的问题：** 跨数据中心管理数据，并尽可能提供接近传统数据库的事务语义。

**设计思想：**

- 数据在多个节点和数据中心之间分片。
- 使用 Paxos 管理复制状态。
- 使用 MVCC 管理多版本数据。
- 借助 TrueTime 的时间不确定性机制支持外部一致性。

**可迁移经验：** 分布式事务并不是把单机事务简单搬到多台机器上，而需要解决数据复制、节点协调和全局事务顺序等问题。

论文：<https://static.googleusercontent.com/media/research.google.com/en/us/archive/spanner-osdi2012.pdf>

## 7.6 ClickHouse：面向海量数据分析的列式数据库

**研究重点：** 如何对大量结构化事件进行高吞吐写入和高性能分析。

**代表技术：** Columnar Storage、MergeTree、Sparse Index、Vectorized Execution。

**解决的问题：** 日志、埋点、行为事件和监控数据往往具有大数据量、写入持续、分析查询复杂的特征。

**设计思想：**

- 通过列式存储减少无关字段读取。
- 使用数据排序键组织数据。
- 通过数据 Parts 和后台 Merge 管理数据。
- 通过稀疏索引跳过不需要读取的数据块。

ClickHouse 的 MergeTree 将数据组织为不可变的数据 Parts，列数据分别存储，并利用稀疏索引减少读取量。

**可迁移经验：** 对于数据分析场景，存储布局和批量计算方式往往比传统事务型索引更重要。

**局限与失败风险：**

- 不应直接将其当作传统 OLTP 数据库使用。
- 实时更新、频繁小事务和复杂事务具有不同的设计成本。
- 表排序键与分区策略必须匹配实际分析查询。

官方资料：<https://clickhouse.com/docs>

## 7.7 Elasticsearch：全文搜索引擎

**研究重点：** 如何实现文本索引、相关性排序和分布式搜索。

**代表技术：** Inverted Index、Analyzer、Lucene、Shard、Replica。

**解决的问题：** 业务数据库擅长根据明确字段查找数据，但搜索“包含类似关键词的文章”涉及文本分析与相关性排序。

**设计思想：**

- 分词和文本预处理。
- 建立词项到文档的倒排索引。
- 使用相关性模型排序。
- 将索引分片分布在不同节点。

**可迁移经验：** 数据库和搜索引擎可以分工：业务数据库维护权威数据，搜索引擎维护为搜索场景优化的索引数据。

**局限与失败风险：**

- 数据库与搜索索引之间可能存在同步延迟。
- 搜索结果不一定与业务数据库实时状态完全一致。
- 搜索索引需要额外的资源和生命周期管理。

官方资料：<https://www.elastic.co/docs>

## 7.8 Milvus / pgvector：AI 向量检索

**研究重点：** 如何使用向量表示数据，并快速找到语义或数学距离相近的对象。

**代表技术：** Embedding、ANN、HNSW、IVF、Similarity Search。

**解决的问题：** 传统关系型数据库擅长精确条件查询，但 AI 应用需要根据语义相似度寻找内容。

**设计思想：**

- 将文本、图片等内容转换为向量。
- 使用向量索引加快相似性搜索。
- 根据距离或相似性计算返回候选结果。
- 结合过滤条件、关键词检索和重排序。

HNSW 使用多层图结构帮助搜索过程逐步接近目标向量。pgvector 提供精确最近邻查询以及 HNSW、IVFFlat 等近似最近邻索引；近似搜索需要在速度、内存和召回率之间权衡。

**可迁移经验：** 向量数据库并不是简单地替代关系数据库。一个 AI 应用可能同时使用：

- MySQL：业务用户与权限。
- Object Storage：原始文件。
- Elasticsearch：关键词搜索。
- Vector Database：语义检索。

**局限与失败风险：**

- 向量质量依赖 Embedding 模型。
- 近似搜索可能牺牲召回率。
- 需要处理数据更新、删除与索引同步。
- 向量相似性并不等同于真实语义正确性。

官方资料：

- Milvus：<https://milvus.io/docs>
- pgvector：<https://github.com/pgvector/pgvector>

---

# 8. 权威书籍、论文、课程与资料

资料体系建议分成六类。

## 8.1 第一类：经典教材

| 书籍 | 作者 | 研究重点 | 推荐阶段 |
|---|---|---|---|
| Database System Concepts（7th） | Silberschatz、Korth、Sudarshan | 数据库基础、关系模型、事务、恢复 | 基础 |
| Database Management Systems | Raghu Ramakrishnan、Johannes Gehrke | 数据模型、查询处理、存储与事务 | 基础至核心 |
| Designing Data-Intensive Applications（第二版） | Martin Kleppmann、Chris Riccomini | 分布式系统、存储、复制、一致性、数据架构 | 核心至进阶 |
| Database Internals | Alex Petrov | 存储引擎、B-Tree、LSM、分布式系统 | 进阶 |
| Fundamentals of Database Systems | Elmasri、Navathe | 数据库设计、数据模型和理论 | 基础 |

### Database System Concepts

作者：Avi Silberschatz、Henry F. Korth、S. Sudarshan。

推荐理由：最适合建立数据库的理论框架。包含关系模型、SQL、事务、索引、查询优化和数据库恢复等内容。

- 配套网站：<https://db-book.com/>

### Designing Data-Intensive Applications（第二版）

作者：Martin Kleppmann、Chris Riccomini。

推荐理由：从数据系统架构角度研究数据库、分布式系统、复制、分区、一致性和数据处理。

- 第二版出版信息：<https://www.oreilly.com/library/view/designing-data-intensive-applications/9781098119058/>

### Database Internals

作者：Alex Petrov，2019。

推荐理由：深入理解数据库内部存储结构、B-Tree、LSM-Tree、分布式存储，是从使用者进入数据库实现层的重要资料。

- 出版信息：<https://www.oreilly.com/library/view/database-internals/9781492040330/>

**建议阅读顺序：** Database System Concepts → Designing Data-Intensive Applications → Database Internals。三本书分别承担理论基础、数据系统架构和底层实现三个任务，不需要同时从第一页读到最后一页。

## 8.2 第二类：经典论文

论文应该按照它解决的技术问题进行归档，而不是单独堆积。

| 论文 | 作者 / 年份 | 核心贡献 | 对应模块 |
|---|---|---|---|
| A Relational Model of Data for Large Shared Data Banks | E. F. Codd，1970 | 关系模型的经典奠基工作 | 01、02 |
| Access Path Selection in a Relational Database Management System | Selinger 等，1979 | 查询优化和访问路径选择 | 03 |
| ARIES: A Transaction Recovery Method | C. Mohan 等，1992 | 基于 WAL 的事务恢复机制 | 05 |
| The Log-Structured Merge-Tree | O'Neil 等，1996 | LSM-Tree 存储索引思想 | 04 |
| Brewer's Conjecture and the Feasibility of Consistent, Available, Partition-Tolerant Web Services | Gilbert、Lynch，2002 | CAP 定理的形式化证明 | 06 |
| Bigtable: A Distributed Storage System for Structured Data | Chang 等，2006 | 分布式宽列存储 | 06、07 |
| Dynamo: Amazon's Highly Available Key-value Store | DeCandia 等，2007 | 高可用分布式 KV 系统 | 06、07 |
| Spanner: Google's Globally-Distributed Database | Corbett 等，2012 | 全球分布式事务数据库 | 05、06 |
| In Search of an Understandable Consensus Algorithm | Ongaro、Ousterhout，2014 | Raft 共识算法 | 06 |

推荐阅读：

- Codd 1970：<https://research.ibm.com/publications/a-relational-model-of-data-for-large-shared-data-banks>
- System R 查询优化：<https://research.ibm.com/publications/access-path-selection-in-a-relational-database-management-system>
- ARIES：<https://research.ibm.com/publications/aries-a-transaction-recovery-method-supporting-fine-granularity-locking-and-partial-rollbacks-using-write-ahead-logging>
- LSM-Tree：<https://dsf.berkeley.edu/cs286/papers/lsm-acta1996.pdf>
- CAP 相关研究：<https://dspace.mit.edu/entities/publication/dfcb6512-af44-4fc9-8e8b-1a8f28f1b53a>
- Dynamo：<https://assets.amazon.science/ac/1d/eb50c4064c538c8ac440ce6a1d91/dynamo-amazons-highly-available-key-value-store.pdf>
- Spanner：<https://static.googleusercontent.com/media/research.google.com/en/us/archive/spanner-osdi2012.pdf>
- Raft：<https://www.usenix.org/node/184041>

## 8.3 第三类：主流数据库官方技术文档

官方文档应该是研究具体产品的第一手资料，优先级通常高于博客和二手教程。

| 产品 | 官方资料 | 重点研究方向 |
|---|---|---|
| MySQL | <https://dev.mysql.com/doc/refman/8.4/en/> | InnoDB、事务、索引、复制 |
| PostgreSQL | <https://www.postgresql.org/docs/current/> | MVCC、WAL、执行计划、索引 |
| Oracle | <https://docs.oracle.com/en/database/oracle/oracle-database/21/cncpt/> | 实例、内存、存储、事务 |
| MongoDB | <https://www.mongodb.com/docs/manual/> | 文档模型、复制、分片 |
| Redis | <https://redis.io/docs/latest/> | 数据结构、持久化、复制 |
| Cassandra | <https://cassandra.apache.org/doc/latest/> | LSM、分区、复制 |
| TiDB | <https://docs.pingcap.com/tidb/stable/> | 分布式 SQL、TiKV、Raft |
| OceanBase | <https://www.oceanbase.com/docs> | 分布式事务、Paxos、存储 |
| ClickHouse | <https://clickhouse.com/docs> | MergeTree、列式存储 |
| Snowflake | <https://docs.snowflake.com/en/> | 云数据仓库、计算存储分离 |
| BigQuery | <https://cloud.google.com/bigquery/docs> | 大规模分析、Serverless |
| Elasticsearch | <https://www.elastic.co/docs> | 倒排索引、分片、搜索 |
| Neo4j | <https://neo4j.com/docs/> | 属性图、Cypher |
| Milvus | <https://milvus.io/docs> | 向量索引、ANN、检索 |
| DuckDB | <https://duckdb.org/docs/> | 嵌入式分析 |

## 8.4 第四类：大学课程

### Carnegie Mellon University：15-445 / 15-645 — Intro to Database Systems

非常适合研究数据库内部实现，包括存储引擎、索引、事务、恢复、查询优化和并行数据库。

特别推荐：将课程项目、实验和理论一起学习。

- 课程主页：<https://15445.courses.cs.cmu.edu/fall2026/>

### MIT：6.5830 — Database Systems

偏重数据库理论研究与经典论文阅读，适合在理解基本概念之后使用。

- 课程主页：<https://dsg.csail.mit.edu/6.5830/>

## 8.5 第五类：专业技术社区与研究资料

| 组织 / 社区 | 研究价值 |
|---|---|
| ACM SIGMOD | 数据库理论、系统、查询优化和存储 |
| VLDB | 大规模数据管理和数据库系统研究 |
| IEEE ICDE | 数据工程、数据库和数据管理 |
| USENIX | 分布式系统、存储与系统工程 |
| Apache Software Foundation | Cassandra、HBase、Iceberg 等开源项目 |
| CMU Database Group | 数据库实现与学术研究 |
| PostgreSQL Community | 关系型数据库技术演进 |
| TiDB Community | 分布式 SQL 的工程实践 |

建议重点关注 SIGMOD、VLDB、ICDE 三类数据库研究会议。

## 8.6 第六类：行业资料与实践

行业资料应该帮助理解数据库如何在实际业务中落地。重点关注：

- 云厂商数据库架构白皮书。
- 互联网公司数据库技术实践。
- 大规模故障复盘。
- 数据库性能测试及基准测试报告。
- 数据库内核源码分析。
- 云数据库迁移与成本优化案例。

特别推荐建立一个 Benchmark 专题，研究：

- TPC-C：典型事务处理负载。
- TPC-H：决策支持与分析型查询。
- TPC-DS：复杂分析工作负载。
- YCSB：多种分布式数据系统的访问负载测试框架。

注意：Benchmark 得分不能直接等同于实际生产表现。测试数据规模、硬件、参数、并发、数据模型与一致性配置都必须一起记录。

---

# 9. 分阶段研究路线

建议采用“理论基础 → 内部机制 → 分布式架构 → 数据库产品 → 综合应用”的顺序。不要一开始同时安装十几种数据库。应该先理解共同原理，再研究产品差异。

## 9.1 四个研究阶段

### 阶段一：基础认知

**目标：建立共同语言。建议用时：2–3 周。**

**研究模块：** 01、02、03 的基础部分。

研究内容：

- 数据库发展历史、DBMS、数据模型。
- 关系模型、ER 模型、数据库范式。
- SQL、关系代数。
- OLTP、OLAP。
- 数据库整体架构。

核心问题：

- 数据库究竟解决什么问题？
- 为什么需要关系模型？
- SQL 为什么可以独立于具体数据存储方式？
- DBMS 内部有哪些主要组件？

实践任务：

- 安装 MySQL、PostgreSQL。
- 使用相同业务模型建立两套数据库。
- 熟悉 SQL、索引、执行计划。

**阶段成果：** 能够解释关系型数据库的基本原理和整体组成。

### 阶段二：核心机制

**目标：理解数据库内部原理。建议用时：4–6 周。**

**研究模块：** 03、04、05。

研究内容：

- SQL 解析、优化器、执行器。
- B+Tree、LSM-Tree。
- Buffer Pool、页、日志。
- ACID、MVCC、锁。
- 隔离级别、故障恢复。

核心问题：

- 一个 SQL 是如何被执行的？
- 索引到底如何工作？
- 为什么增加索引可能降低写入性能？
- MySQL 如何实现事务隔离？
- 数据库宕机之后如何恢复？

实践任务：

- 对比索引和全表扫描。
- 分析 MySQL EXPLAIN。
- 使用多个事务模拟并发异常。
- 比较 MySQL 和 PostgreSQL 的 MVCC 实现。
- 研究慢查询、锁等待和 Buffer Pool。

**阶段成果：** 能够解释常见数据库性能问题背后的底层原因。

### 阶段三：分布式架构与数据库产品

**目标：理解技术路线的差异。建议用时：4–6 周。**

**研究模块：** 06、07。

研究内容：

- CAP、Raft、Paxos。
- 分片、复制、一致性。
- 分布式事务。
- NoSQL 与 NewSQL。
- OLAP、搜索、图、时序和向量数据库。

核心问题：

- 为什么有些业务不适合传统 RDBMS？
- Cassandra 为什么使用 LSM-Tree？
- TiDB 如何实现分布式 SQL？
- ClickHouse 为什么使用列式存储？
- Elasticsearch 为什么使用倒排索引？
- 向量数据库与传统数据库有什么关系？

实践任务：

- 部署 Redis、MongoDB。
- 研究 TiDB 或 OceanBase 的架构。
- 使用 ClickHouse 分析模拟业务事件。
- 使用 Elasticsearch 实现全文搜索。
- 使用 pgvector 或 Milvus 实现向量相似性检索。

**阶段成果：** 能够根据业务负载解释不同数据库产品的技术选择。

### 阶段四：架构实践与独立研究

**目标：形成数据库设计能力。建议持续进行。**

**研究模块：** 06、07、08。

研究内容：

- 数据库选型。
- 数据架构设计。
- 数据一致性。
- 多数据库协作。
- 性能、可靠性与成本。
- 源码和学术论文研究。

核心问题：

- 什么样的业务应该选择什么数据库？
- 什么情况下需要分库分表？
- 如何设计读写分离和高可用？
- 如何避免多数据库架构的数据一致性问题？
- 如何进行容量规划？

实践任务：

- 设计一个中型互联网应用的数据架构。
- 为不同业务模块选择数据库。
- 编写技术选型报告。
- 制定备份恢复方案。
- 进行性能压力测试和故障模拟。

**阶段成果：** 能够独立完成数据库选型、技术论证和架构设计。

## 9.2 学习依赖关系

| 研究主题 | 前置知识 |
|---|---|
| 关系模型 | 集合、基本逻辑 |
| 关系代数 | 集合运算、关系模型 |
| 查询优化 | SQL、关系代数、数据结构 |
| B+Tree | 树、磁盘、数据页 |
| LSM-Tree | B+Tree、磁盘 I/O、排序与合并 |
| MVCC | 事务、并发、版本管理 |
| WAL | 事务、持久化、故障恢复 |
| CAP | 网络、分布式系统 |
| Raft | 分布式系统、复制日志 |
| 2PC | 事务、分布式通信 |
| 分布式 SQL | SQL、事务、分片、复制 |
| 列式数据库 | 数据布局、压缩、批量计算 |
| 搜索引擎 | 倒排索引、文本处理 |
| 向量数据库 | 线性代数、向量距离、ANN |

## 9.3 推荐的产品研究顺序

| 优先级 | 产品 | 重点研究价值 |
|---|---|---|
| P0 | MySQL InnoDB | 关系型数据库与事务基础 |
| P0 | PostgreSQL | MVCC、查询优化、索引和扩展体系 |
| P0 | Redis | 内存数据结构、缓存、持久化 |
| P1 | MongoDB | 文档数据库和数据建模 |
| P1 | TiDB / OceanBase | 分布式 SQL |
| P1 | Cassandra | 分布式 NoSQL 和 LSM-Tree |
| P1 | ClickHouse | 列式存储与 OLAP |
| P1 | Elasticsearch | 搜索引擎与倒排索引 |
| P2 | Snowflake / BigQuery | 云数据仓库 |
| P2 | Neo4j | 图数据模型 |
| P2 | TimescaleDB / InfluxDB | 时序数据管理 |
| P2 | Milvus / pgvector | 向量数据库 |
| P2 | DuckDB | 嵌入式分析数据库 |

P0、P1、P2 是研究优先级，不代表产品的市场排名。

## 9.4 数据库产品横向研究矩阵

建议每研究一个数据库，都使用相同的比较维度。

| 对比维度 | 需要研究的问题 |
|---|---|
| 产品定位 | 解决哪类数据管理问题？ |
| 数据模型 | 关系、文档、键值、宽列、图还是向量？ |
| 典型负载 | OLTP、OLAP、读多写少还是写多读少？ |
| 存储引擎 | B+Tree、LSM、列式存储还是其他？ |
| 索引结构 | 支持哪些索引？ |
| 查询引擎 | SQL、文档查询、图查询还是专用 API？ |
| 事务模型 | 是否支持 ACID？隔离级别如何？ |
| 一致性 | 强一致、最终一致或可配置？ |
| 扩展方式 | 垂直扩展、分片、复制还是计算存储分离？ |
| 高可用 | 如何处理节点故障？ |
| 性能瓶颈 | 读、写、网络、CPU、内存还是磁盘？ |
| 成本 | 资源成本、维护成本、迁移成本 |
| 局限 | 哪类工作负载不适合？ |

建议重点比较以下几组：

### 关系型数据库：MySQL vs PostgreSQL vs Oracle

重点研究事务和 MVCC 实现、存储引擎设计、索引结构、SQL 优化器、扩展能力和企业级高可用。

### NoSQL：Redis vs MongoDB vs Cassandra

重点研究数据模型、查询模型、存储结构、一致性语义和扩展方式。

### 分析型数据库：ClickHouse vs Snowflake vs BigQuery

重点研究存储格式、列式压缩、MPP、计算与存储分离、数据导入与查询成本。

### 分布式 SQL：TiDB vs OceanBase vs Spanner

重点研究 SQL 层与存储层分离、分片与数据调度、Raft / Paxos、分布式事务、多副本一致性和跨地域部署。

## 9.5 面向 Java 后端工程师的实践路线

建议把熟悉的 MySQL、Redis 和实际业务场景作为实验基础，再逐渐引入其他数据库。这样比完全脱离已有技术栈从头学习更容易理解数据库之间的差异。

### 综合实践项目：社交应用数据架构

```mermaid
flowchart TB
    A[Java Spring 应用<br/>用户、会员、聊天、搜索、推荐、数据统计]
    A --> B[MySQL<br/>用户账户、会员、订单、支付、核心业务数据]
    A --> C[Redis<br/>Session、在线状态、缓存、计数、限流]
    A --> D[Elasticsearch<br/>消息全文搜索、内容检索]
    A --> E[ClickHouse<br/>用户行为、聊天事件、业务分析]
    A --> F[Cassandra / TiDB<br/>研究海量消息存储或分布式关系型方案]
    A --> G[Milvus / pgvector<br/>AI 陪聊知识检索、语义匹配]
```

这是用于研究技术分工的架构练习，并不是建议将所有这些系统同时部署到一个实际项目中。

建议完成五个实验：

1. **事务实验：** 在 MySQL 实现会员充值和扣费，研究并发扣减、事务隔离和数据一致性。
2. **缓存实验：** 使用 Redis 实现会员信息缓存、在线状态和计数器，研究缓存穿透、击穿、雪崩及一致性。
3. **搜索实验：** 将聊天消息同步至 Elasticsearch，实现全文检索，并研究索引同步延迟。
4. **分析实验：** 将用户行为事件写入 ClickHouse，分析留存、活跃、会员转化和消息量。
5. **AI 检索实验：** 将知识文档转换为 Embedding，分别用 pgvector 或 Milvus 进行语义检索。

每次实验建议记录：

- 数据量。
- 数据写入速度。
- 查询延迟 P50、P95、P99。
- CPU、内存和磁盘使用。
- 索引空间。
- 并发量。
- 数据一致性表现。
- 故障恢复表现。

重点是通过实验验证原理，而不是单纯获得一个性能数字。

---

# 10. 总体知识架构图

建议将知识体系转换成 Mermaid 图。总图放在专题首页，局部图放入对应模块的笔记中。

## 10.1 宏观知识架构图

这张图体现从基础理论到数据库产品，再到实际应用的整体关系。

```mermaid
flowchart TB
    A[市场主流数据库研究体系]

    A --> B[01 数据库基础理论]
    A --> C[02 数据模型与查询语言]
    A --> D[03 DBMS 内部架构]
    A --> E[04 存储引擎与索引]
    A --> F[05 事务与并发控制]
    A --> G[06 分布式数据库]
    A --> H[07 主流数据库产品]
    A --> I[08 工程实践与应用]

    B --> B1[数据管理发展]
    B --> B2[数据独立性]
    B --> B3[ACID / CAP]
    B --> B4[OLTP / OLAP]

    C --> C1[关系模型]
    C --> C2[NoSQL 数据模型]
    C --> C3[SQL / 关系代数]
    C --> C4[数据建模与范式]

    C1 --> D
    C2 --> D

    D --> D1[SQL Parser]
    D --> D2[Query Optimizer]
    D --> D3[Execution Engine]
    D --> D4[Memory Manager]

    D --> E
    E --> E1[B+Tree]
    E --> E2[LSM-Tree]
    E --> E3[Row / Column Storage]
    E --> E4[Specialized Index]

    E --> F
    F --> F1[Lock / MVCC]
    F --> F2[Isolation Level]
    F --> F3[WAL / Redo / Undo]
    F --> F4[Crash Recovery]

    F --> G
    G --> G1[Sharding]
    G --> G2[Replication]
    G --> G3[Raft / Paxos]
    G --> G4[Distributed Transaction]

    G --> H
    H --> H1[关系型 / 分布式 SQL]
    H --> H2[KV / 文档 / 宽列]
    H --> H3[分析型数据库]
    H --> H4[搜索 / 图 / 时序 / 向量]

    H --> I
    I --> I1[数据库选型]
    I --> I2[性能优化]
    I --> I3[高可用与容灾]
    I --> I4[多数据库架构]

    I --> J[现实业务应用与持续研究]
```

## 10.2 局部图一：数据库内部运行架构

重点理解 SQL 从接收到执行的完整路径。

```mermaid
flowchart TB
    A[Application / Client]
    B[Connection Management]
    C[SQL Parser]
    D[Semantic Analysis]
    E[Query Optimizer]
    F[Execution Plan]
    G[Execution Engine]
    H[Storage Engine]

    A --> B --> C --> D --> E --> F --> G --> H

    H --> I[Buffer Pool / Cache]
    H --> J[Index Manager]
    H --> K[Disk Storage]

    G --> L[Transaction Manager]
    L --> M[Lock / MVCC]
    L --> N[WAL / Redo / Undo]

    N --> K
    I --> K
    J --> K

    H --> O[Result]
    O --> A
```

节点关系说明：

- Parser：将 SQL 转化为内部语法结构。
- Optimizer：确定访问路径和执行顺序。
- Execution Engine：执行查询算子。
- Storage Engine：读取和修改数据。
- Buffer Pool：缓存数据页。
- Transaction Manager：维护事务执行和并发控制。
- WAL：支持持久化和故障恢复。

## 10.3 局部图二：事务与故障恢复架构

```mermaid
flowchart TB
    A[Client Transaction]
    B[Transaction Manager]
    C[Concurrency Control]

    A --> B
    B --> C

    C --> D[Lock]
    C --> E[MVCC]

    B --> F[Data Modification]
    F --> G[Undo Log]
    F --> H[Redo / WAL]

    H --> I[Durable Log]
    F --> J[Buffer Pool]
    J --> K[Data Files]

    I --> L[Commit]
    L --> M[Transaction Success]

    K --> N[Crash]
    I --> N
    N --> O[Recovery]
    O --> P[Redo / Undo]
    P --> Q[Consistent Database State]
```

需要特别研究：事务提交是否代表数据页已经写入数据文件？答案是否一定如此？Redo Log 和 Checkpoint 在中间承担什么作用？

## 10.4 局部图三：分布式数据库架构

```mermaid
flowchart TB
    A[Client Application]
    B[SQL Gateway / Coordinator]

    A --> B

    B --> C[Node A]
    B --> D[Node B]
    B --> E[Node C]

    C --> C1[Shard 1]
    D --> D1[Shard 2]
    E --> E1[Shard 3]

    C1 --> F[Replica Group]
    D1 --> F
    E1 --> F

    F --> G[Consensus / Raft / Paxos]

    G --> H[Leader]
    G --> I[Follower]
    G --> J[Follower]

    K[Transaction Coordinator] --> C
    K --> D
    K --> E

    L[Metadata / Placement Service] --> C
    L --> D
    L --> E
```

这张图主要体现：

- SQL 协调层和存储节点的分工。
- 数据分片与副本关系。
- 共识协议如何维护复制状态。
- 分布式事务需要跨节点协调。
- 元数据服务负责数据位置和节点管理。

注意：这是典型分布式数据库的概念架构，不是 TiDB、OceanBase 或 Spanner 某一个产品的完整实现图。

## 10.5 局部图四：数据库产品分类与技术分化

```mermaid
flowchart TD
    A[Database Systems]

    A --> B[Relational]
    A --> C[NoSQL]
    A --> D[Analytical]
    A --> E[Specialized]

    B --> B1[Traditional RDBMS]
    B --> B2[Distributed SQL]

    B1 --> B11[MySQL]
    B1 --> B12[PostgreSQL]
    B1 --> B13[Oracle]

    B2 --> B21[TiDB]
    B2 --> B22[OceanBase]
    B2 --> B23[Spanner]

    C --> C1[Key-Value]
    C --> C2[Document]
    C --> C3[Wide-Column]

    C1 --> C11[Redis]
    C1 --> C12[DynamoDB]
    C2 --> C21[MongoDB]
    C3 --> C31[Cassandra]
    C3 --> C32[HBase]

    D --> D1[Columnar OLAP]
    D --> D2[Cloud Warehouse]

    D1 --> D11[ClickHouse]
    D1 --> D12[Doris]
    D2 --> D21[Snowflake]
    D2 --> D22[BigQuery]

    E --> E1[Search]
    E --> E2[Graph]
    E --> E3[Time Series]
    E --> E4[Vector]

    E1 --> E11[Elasticsearch]
    E2 --> E21[Neo4j]
    E3 --> E31[TimescaleDB]
    E4 --> E41[Milvus]
    E4 --> E42[pgvector]
```

## 10.6 后续转换为 draw.io 的建议

建议采用四层节点组织方式，而不是将所有知识都塞进一张图。

| 图层 | 节点类型 | 示例 |
|---|---|---|
| L1 | 研究领域 | 数据库基础理论 |
| L2 | 技术模块 | 事务与并发控制 |
| L3 | 核心技术 | MVCC、2PL、WAL |
| L4 | 产品实现 | MySQL MVCC、PostgreSQL MVCC |

节点之间使用有明确含义的连接线：

- `IS-A`：分类关系。
- `PART-OF`：组成关系。
- `DEPENDS-ON`：前置依赖。
- `IMPLEMENTS`：技术实现。
- `OPTIMIZES`：性能优化关系。
- `CONTRASTS-WITH`：技术对比。
- `EVOLVED-FROM`：技术演化。
- `USED-FOR`：应用场景。

后续可以用 draw.io 绘制可编辑的产品架构图、技术原理图和数据流转图。

---

# 11. 长期知识库组织建议

研究专题不是一次性阅读任务，而是一个可以长期扩展的知识工程。建议将本专题建设为独立 Area。

## 11.1 推荐目录结构

建议在 Obsidian 的 `20_Areas` 下新增：

```text
20_Areas/
└── 数据库系统/
    ├── 00_专题总览/
    │   ├── 数据库系统研究地图.md
    │   ├── 数据库技术演化史.md
    │   ├── 数据库分类体系.md
    │   ├── 核心概念索引.md
    │   └── 数据库选型决策框架.md
    │
    ├── 01_数据库基础理论/
    │   ├── DBMS基本原理.md
    │   ├── 数据独立性.md
    │   ├── ACID.md
    │   ├── CAP定理.md
    │   ├── OLTP与OLAP.md
    │   └── 数据库评价体系.md
    │
    ├── 02_数据模型与查询语言/
    │   ├── 关系模型.md
    │   ├── 关系代数.md
    │   ├── 数据库范式.md
    │   ├── ER模型.md
    │   ├── SQL执行原理.md
    │   ├── 文档数据模型.md
    │   └── 图数据模型.md
    │
    ├── 03_DBMS内部架构/
    │   ├── DBMS整体架构.md
    │   ├── SQL解析器.md
    │   ├── 查询优化器.md
    │   ├── 查询执行器.md
    │   ├── BufferPool.md
    │   └── 数据库内存管理.md
    │
    ├── 04_存储引擎与索引/
    │   ├── 磁盘与内存.md
    │   ├── Page与Record.md
    │   ├── B+Tree.md
    │   ├── LSM-Tree.md
    │   ├── 行存储与列存储.md
    │   ├── 倒排索引.md
    │   ├── 向量索引.md
    │   └── Compaction.md
    │
    ├── 05_事务与并发控制/
    │   ├── 事务原理.md
    │   ├── 隔离级别.md
    │   ├── 锁机制.md
    │   ├── MVCC.md
    │   ├── WAL.md
    │   ├── Redo与Undo.md
    │   ├── Checkpoint.md
    │   └── CrashRecovery.md
    │
    ├── 06_分布式数据库/
    │   ├── SharedNothing.md
    │   ├── 分片与复制.md
    │   ├── ConsistentHashing.md
    │   ├── Paxos.md
    │   ├── Raft.md
    │   ├── Quorum.md
    │   ├── 2PC.md
    │   └── DistributedTransaction.md
    │
    ├── 07_数据库产品/
    │   ├── 01_关系型数据库/
    │   │   ├── MySQL/
    │   │   ├── PostgreSQL/
    │   │   ├── Oracle/
    │   │   └── SQLite/
    │   ├── 02_分布式SQL/
    │   │   ├── TiDB/
    │   │   ├── OceanBase/
    │   │   ├── Spanner/
    │   │   └── CockroachDB/
    │   ├── 03_NoSQL/
    │   │   ├── Redis/
    │   │   ├── MongoDB/
    │   │   └── Cassandra/
    │   ├── 04_分析型数据库/
    │   │   ├── ClickHouse/
    │   │   ├── Snowflake/
    │   │   ├── BigQuery/
    │   │   └── DuckDB/
    │   └── 05_专用数据库/
    │       ├── Elasticsearch/
    │       ├── Neo4j/
    │       ├── TimescaleDB/
    │       └── Milvus/
    │
    ├── 08_工程实践/
    │   ├── 数据库选型/
    │   ├── SQL性能优化/
    │   ├── 数据建模/
    │   ├── 数据库高可用/
    │   ├── 数据迁移/
    │   ├── 多数据库架构/
    │   └── 容量规划/
    │
    ├── 90_经典案例/
    │   ├── Dynamo.md
    │   ├── Bigtable.md
    │   ├── Spanner.md
    │   ├── Cassandra.md
    │   └── 大规模互联网数据库架构.md
    │
    ├── 91_文献与课程/
    │   ├── 经典书籍.md
    │   ├── 重要论文.md
    │   ├── 官方技术文档.md
    │   ├── 大学课程.md
    │   └── 行业技术报告.md
    │
    ├── 92_实践实验/
    │   ├── MySQL实验/
    │   ├── PostgreSQL实验/
    │   ├── Redis实验/
    │   ├── 分布式数据库实验/
    │   └── 性能测试/
    │
    ├── 93_研究问题/
    │   ├── 待研究问题.md
    │   ├── 理论争议.md
    │   └── 知识缺口.md
    │
    └── _assets/
        └── diagrams/
```

## 11.2 建立八种知识资料库

| 知识库 | 记录内容 | 归属 |
|---|---|---|
| 核心概念库 | MVCC、B+Tree、WAL 等 | 01–06 |
| 核心理论库 | ACID、CAP、关系模型等 | 01、02、05、06 |
| 产品研究库 | 数据库定位、架构、技术特点 | 07 |
| 论文文献库 | 经典论文、作者、研究结论 | 91 |
| 经典案例库 | Dynamo、Spanner 等架构分析 | 90 |
| 实践实验库 | SQL 测试、并发实验、性能数据 | 92 |
| 知识关系库 | 技术依赖、因果、实现和对比关系 | 00 |
| 研究问题库 | 未解决问题、争议及知识缺口 | 93 |

## 11.3 每个数据库产品使用统一模板

例如研究 MySQL 时，不应该仅记录命令，而应该建立下面的知识结构。

```markdown
---
title: MySQL
aliases: []
tags:
  - 数据库产品
  - 关系型数据库
status: researching
product-version: "填写研究版本"
---

# MySQL

## 1. 产品定位
- 主要解决什么问题
- 适合哪些业务
- 不适合哪些场景

## 2. 发展历史
- 关键技术演进
- 重要版本变化

## 3. 整体系统架构
- Server Layer
- Storage Engine Layer
- Client / Protocol

## 4. 数据模型
- 关系模型
- Schema
- 数据类型

## 5. 存储引擎
- InnoDB
- Buffer Pool
- Page
- B+Tree

## 6. 查询执行
- SQL Parser
- Query Optimizer
- Execution Engine

## 7. 事务机制
- ACID
- MVCC
- Lock
- Redo / Undo

## 8. 分布式能力
- Replication
- Group Replication
- High Availability

## 9. 性能与运维
- EXPLAIN
- Slow Query
- Backup / Recovery
- Monitoring

## 10. 典型应用案例
- 业务场景
- 架构设计
- 局限

## 11. 与其他数据库比较
- PostgreSQL
- Oracle
- TiDB

## 12. 官方文档与论文
- 资料链接
- 版本
- 阅读记录

## 13. 我的理解与待研究问题
```

## 11.4 概念笔记使用统一模板

不要把所有知识都写在一个产品笔记里。例如 MVCC 应该是独立的概念笔记，然后关联 MySQL、PostgreSQL、TiDB 等产品实现。

```markdown
---
title: MVCC
aliases:
  - Multi-Version Concurrency Control
tags:
  - 数据库概念
  - 并发控制
status: researching
---

# MVCC

## 1. 概念定义

## 2. 要解决的问题

## 3. 产生背景

## 4. 核心原理

## 5. 数据结构

## 6. 工作流程

## 7. 典型实现
- [[MySQL]]
- [[PostgreSQL]]
- [[TiDB]]

## 8. 优势与局限

## 9. 与其他机制的关系
- [[Lock]]
- [[Isolation Level]]
- [[WAL]]
- [[Transaction]]

## 10. 实验与代码

## 11. 参考资料

## 12. 尚未理解的问题
```

## 11.5 建立知识图谱

知识之间的链接比单纯的目录更重要。

例如：

```mermaid
flowchart LR
    A[MVCC] -->|解决| B[并发读取问题]
    A -->|属于| C[事务并发控制机制]
    A -->|关联| D[Isolation Level]
    A -->|依赖| E[Version Chain]
    A <-->|互补 / 协同| F[Lock]
    G[MySQL] -->|实现| A
    H[PostgreSQL] -->|实现| A
    I[TiDB] -->|分布式实现| A
```

建议每次新增知识时，至少维护三个关系：

1. 这个知识依赖什么前置知识？
2. 这个知识解决什么问题？
3. 哪些数据库产品使用了它？

这样知识库就会逐渐从目录集合转变为真正的知识网络。

## 11.6 长期研究更新机制

| 更新周期 | 研究任务 |
|---|---|
| 每周 | 整理新论文、新产品技术文章 |
| 每月 | 更新产品架构、核心版本变化 |
| 每季度 | 重新比较主流数据库技术路线 |
| 每半年 | 梳理知识图谱、检查知识缺口 |
| 每年 | 更新整个专题研究架构 |

特别是产品知识需要记录版本。同一个数据库在不同版本中，可能在存储引擎、事务、索引、复制、查询优化方面发生变化。概念知识可以长期复用，产品实现知识则应该明确版本范围。

---

# 12. 值得进一步深入研究的关键问题

建议从下面十二个问题中逐步选择专题深入研究。它们比单纯学习某个数据库的使用命令更有长期价值。

## 12.1 数据库设计的根本问题

### 问题一：为什么关系模型能够成为数据库的主流基础模型？

研究方向：

- 关系模型的数学基础。
- 关系代数与关系演算。
- 数据独立性。
- 关系模型与文档模型的差异。

### 问题二：为什么不同数据库具有不同的存储引擎？

研究方向：

- 磁盘 I/O 成本。
- B+Tree 与 LSM-Tree。
- 行式与列式存储。
- 写放大、读放大与空间放大。
- 存储结构与工作负载的匹配关系。

## 12.2 数据库性能与事务问题

### 问题三：数据库查询优化器是如何选择最佳执行计划的？

研究方向：

- Cost Model。
- 统计信息。
- Join Order。
- Nested Loop Join。
- Hash Join。
- Merge Join。
- 查询计划错误估算。

### 问题四：MVCC 为什么能够降低并发冲突？

研究方向：

- 多版本数据组织。
- Snapshot。
- 可见性判断。
- 版本清理。
- MVCC 与锁的关系。
- 不同数据库的 MVCC 实现。

### 问题五：WAL 如何保证数据的可靠性？

研究方向：

- Write-Ahead 原则。
- Redo / Undo。
- Checkpoint。
- fsync。
- 崩溃恢复。
- 复制日志与备份恢复的关系。

## 12.3 分布式数据库问题

### 问题六：为什么分布式数据库很难同时做到高性能和强一致性？

研究方向：

- CAP。
- PACELC。
- 网络延迟。
- Quorum。
- Raft / Paxos。
- 强一致性与线性一致性。
- 多副本写入。

### 问题七：分布式 SQL 是如何实现传统关系型事务的？

研究方向：

- SQL 层与 KV 层。
- Region / Tablet。
- 事务协调器。
- 分布式 MVCC。
- 2PC。
- Raft 复制。
- 数据重新分布。

### 问题八：分库分表为什么会增加系统复杂度？

研究方向：

- Sharding Key。
- 跨分片 JOIN。
- 全局唯一 ID。
- 分布式事务。
- 数据迁移。
- 水平扩展与应用透明性。

## 12.4 数据库类型演化问题

### 问题九：NoSQL 为什么出现？它真正解决了关系型数据库的哪些问题？

研究方向：

- 大规模互联网应用。
- 非结构化和半结构化数据。
- 分布式存储。
- 高可用。
- 数据模型灵活性。
- NoSQL 的局限与重新融合趋势。

### 问题十：为什么 OLTP 和 OLAP 会产生不同的数据库架构？

研究方向：

- 行存储与列存储。
- 随机 I/O 与顺序扫描。
- 数据压缩。
- MPP。
- 实时分析。
- HTAP。
- Lakehouse。

### 问题十一：向量数据库会如何改变传统数据库的边界？

研究方向：

- Embedding。
- 向量距离。
- ANN。
- HNSW。
- IVF。
- 向量与关键词混合检索。
- 向量数据库与 RDBMS 的融合。

## 12.5 架构设计问题

### 问题十二：一个中大型互联网应用究竟需要多少种数据库？

研究方向：

- 单数据库架构是否已经足够？
- 什么情况下需要 Redis？
- 什么情况下需要 Elasticsearch？
- 什么时候应该引入 ClickHouse？
- 什么时候需要分布式 SQL？
- 如何减少数据同步和跨系统事务成本？
- 多数据库架构如何治理？

这是对前面所有知识的一次综合运用。

---

# 最终研究总结

整个专题的核心认识可以浓缩成下面这张研究地图：

```mermaid
flowchart TB
    A[现实业务的数据管理需求<br/>数据规模、数据结构、查询模式、可靠性和成本]
    A --> B[数据模型与数据库理论<br/>关系模型 / 文档模型 / 键值模型 / 图模型]
    B --> C[数据库核心技术<br/>存储引擎 / 索引 / 查询优化 / 事务 / 恢复]
    C --> D[数据库架构<br/>单机 / 主从复制 / 分片 / 分布式 SQL / 云原生]
    D --> E[市场主流数据库产品<br/>MySQL / PostgreSQL / Redis / MongoDB / TiDB / Cassandra / ClickHouse / Elasticsearch / Milvus 等]
    E --> F[数据库选型与应用架构设计<br/>正确性 / 性能 / 可扩展性 / 可用性 / 运维成本]
```

## 最值得优先掌握的十个知识点

| 优先级 | 知识点 | 为什么重要 |
|---:|---|---|
| 1 | 关系模型与 SQL | 所有关系型数据库的基础 |
| 2 | B+Tree | 理解索引和磁盘存储 |
| 3 | 数据库内部架构 | 理解 SQL 的执行过程 |
| 4 | ACID 与事务隔离级别 | 理解数据正确性 |
| 5 | MVCC | 理解现代数据库并发控制 |
| 6 | WAL 与故障恢复 | 理解持久化机制 |
| 7 | LSM-Tree | 理解大量写入型数据库 |
| 8 | OLTP 与 OLAP | 理解数据库的工作负载差异 |
| 9 | CAP、Raft 与 Paxos | 理解分布式数据库 |
| 10 | 数据库选型与多数据库架构 | 将技术原理转化为工程能力 |

**最终建议：** 不要将这个专题变成 MySQL、Redis、MongoDB、ClickHouse 等产品的独立使用手册。真正值得长期积累的是这些产品背后的共同理论、不同技术路线的设计取舍，以及它们解决现实业务问题的方式。

从 MySQL 和 PostgreSQL 开始建立通用原理，再通过 Redis、Cassandra、ClickHouse、TiDB 等产品研究技术分化，最后形成自己的数据库选型和架构设计方法。这会比单纯掌握更多数据库产品的命令和配置，产生更长期的技术价值。

---

# 附：建议的专题初始化行动清单

- [ ] 在 `20_Areas` 下创建 `数据库系统` 文件夹。
- [ ] 将本文件保存为专题首页或研究地图。
- [ ] 创建 `00_专题总览/数据库系统研究地图.md`，记录核心入口和研究状态。
- [ ] 优先建立关系模型、B+Tree、MVCC、WAL、OLTP/OLAP 五个概念笔记。
- [ ] 安装并准备 MySQL、PostgreSQL、Redis 实验环境。
- [ ] 从同一业务模型开始做 MySQL 与 PostgreSQL 对照实验。
- [ ] 建立产品研究模板，之后每研究一个数据库都使用相同维度。
- [ ] 建立论文、官方文档和实验记录之间的双向链接。
- [ ] 每个重要结论注明来源、产品版本、实验条件和适用范围。

> **研究原则：** 先理解问题，再学习机制；先掌握通用原理，再研究产品实现；先用实验验证，再形成自己的工程判断。
