-- SQL-скрипт создания таблиц базы данных shoeStore2 (MS SQL Server, 3НФ)

CREATE TABLE [dbo].[roles] (
    [id] int NOT NULL PRIMARY KEY,
    [name] nvarchar(50) NOT NULL
);
GO

CREATE TABLE [dbo].[category] (
    [id] int NOT NULL PRIMARY KEY,
    [name] nvarchar(50) NOT NULL
);
GO

CREATE TABLE [dbo].[producer] (
    [id] int NOT NULL PRIMARY KEY,
    [name] nvarchar(50) NOT NULL
);
GO

CREATE TABLE [dbo].[supplier] (
    [id] int NOT NULL PRIMARY KEY,
    [name] nvarchar(50) NOT NULL
);
GO

CREATE TABLE [dbo].[units] (
    [id] int NOT NULL PRIMARY KEY,
    [value] nvarchar(50) NOT NULL
);
GO

CREATE TABLE [dbo].[status] (
    [id] int NOT NULL PRIMARY KEY,
    [name] nvarchar(50) NOT NULL
);
GO

CREATE TABLE [dbo].[delivery_points] (
    [id] int NOT NULL PRIMARY KEY,
    [address] nvarchar(100) NOT NULL
);
GO

CREATE TABLE [dbo].[users.] (
    [id] int NOT NULL PRIMARY KEY,
    [role_id] int NOT NULL,
    [surname] nvarchar(50) NOT NULL,
    [name] nvarchar(50) NOT NULL,
    [patronymic] nvarchar(50) NULL,
    [login] nvarchar(50) NOT NULL,
    [pass] nvarchar(50) NOT NULL,
    FOREIGN KEY ([role_id]) REFERENCES [dbo].[roles]([id])
);
GO

CREATE TABLE [dbo].[products] (
    [article] nvarchar(50) NOT NULL PRIMARY KEY,
    [name] nvarchar(50) NOT NULL,
    [unit_id] int NOT NULL,
    [price] decimal NOT NULL,
    [supplier_id] int NOT NULL,
    [producer_id] int NOT NULL,
    [category_id] int NOT NULL,
    [discount] tinyint NOT NULL,
    [amount] tinyint NOT NULL,
    [description] nvarchar(100) NOT NULL,
    [image] nvarchar(100) NULL,
    FOREIGN KEY ([unit_id]) REFERENCES [dbo].[units]([id]),
    FOREIGN KEY ([supplier_id]) REFERENCES [dbo].[supplier]([id]),
    FOREIGN KEY ([producer_id]) REFERENCES [dbo].[producer]([id]),
    FOREIGN KEY ([category_id]) REFERENCES [dbo].[category]([id])
);
GO

CREATE TABLE [dbo].[orders] (
    [order_number] int NOT NULL PRIMARY KEY,
    [order_date] date NOT NULL,
    [delivery_date] date NULL,
    [dp_id] int NULL,
    [client_id] int NOT NULL,
    [code] smallint NULL,
    [status_id] int NOT NULL,
    FOREIGN KEY ([status_id]) REFERENCES [dbo].[status]([id]),
    FOREIGN KEY ([client_id]) REFERENCES [dbo].[users.]([id]),
    FOREIGN KEY ([dp_id]) REFERENCES [dbo].[delivery_points]([id])
);
GO

CREATE TABLE [dbo].[order_items] (
    [id] int NOT NULL PRIMARY KEY,
    [order_number] int NOT NULL,
    [article] nvarchar(50) NOT NULL,
    [amount] tinyint NOT NULL,
    FOREIGN KEY ([order_number]) REFERENCES [dbo].[orders]([order_number]),
    FOREIGN KEY ([article]) REFERENCES [dbo].[products]([article])
);
GO
