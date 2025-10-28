USE FactoryTrackDB;
GO

-- Idempotent factories 1..9
;WITH nums AS (
  SELECT 1 n UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL
  SELECT 5 UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9
)
INSERT INTO dbo.Factories (Name, Location, IsActive)
SELECT CONCAT('Factory ', n), NULL, 1
FROM nums n
WHERE NOT EXISTS (SELECT 1 FROM dbo.Factories f WHERE f.Name = CONCAT('Factory ', n));
GO

-- Ensure helpful indexes (idempotent)
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Products_FactoryId' AND object_id = OBJECT_ID('dbo.Products'))
  CREATE INDEX IX_Products_FactoryId ON dbo.Products(FactoryId);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Stages_ProductId_Order' AND object_id = OBJECT_ID('dbo.Stages'))
  CREATE INDEX IX_Stages_ProductId_Order ON dbo.Stages(ProductId, StageOrder);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_StageParameters_StageId' AND object_id = OBJECT_ID('dbo.StageParameters'))
  CREATE INDEX IX_StageParameters_StageId ON dbo.StageParameters(StageId);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_StageRecords_StageId' AND object_id = OBJECT_ID('dbo.StageRecords'))
  CREATE INDEX IX_StageRecords_StageId ON dbo.StageRecords(StageId);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_StageParameterValues_RecordId' AND object_id = OBJECT_ID('dbo.StageParameterValues'))
  CREATE INDEX IX_StageParameterValues_RecordId ON dbo.StageParameterValues(StageRecordId);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_WeighBridgeRecords_FactoryId' AND object_id = OBJECT_ID('dbo.WeighBridgeRecords'))
  CREATE INDEX IX_WeighBridgeRecords_FactoryId ON dbo.WeighBridgeRecords(FactoryId);
GO

DECLARE @Factory3Id INT = (SELECT TOP 1 Id FROM dbo.Factories WHERE Name = 'Factory 3');

-- Seed Factory 3 products (idempotent)
IF NOT EXISTS (SELECT 1 FROM dbo.Products WHERE FactoryId = @Factory3Id AND Name = N'Garden Peas')
  INSERT INTO dbo.Products (FactoryId, Name) VALUES (@Factory3Id, N'Garden Peas');
IF NOT EXISTS (SELECT 1 FROM dbo.Products WHERE FactoryId = @Factory3Id AND Name = N'French Beans')
  INSERT INTO dbo.Products (FactoryId, Name) VALUES (@Factory3Id, N'French Beans');
IF NOT EXISTS (SELECT 1 FROM dbo.Products WHERE FactoryId = @Factory3Id AND Name = N'Sweet Corn')
  INSERT INTO dbo.Products (FactoryId, Name) VALUES (@Factory3Id, N'Sweet Corn');

DECLARE @PeasId INT = (SELECT TOP 1 Id FROM dbo.Products WHERE FactoryId = @Factory3Id AND Name = N'Garden Peas');
DECLARE @BeansId INT = (SELECT TOP 1 Id FROM dbo.Products WHERE FactoryId = @Factory3Id AND Name = N'French Beans');
DECLARE @CornId INT = (SELECT TOP 1 Id FROM dbo.Products WHERE FactoryId = @Factory3Id AND Name = N'Sweet Corn');

-- Helper to insert a stage if not exists
-- Parameters: @ProductId, @Order, @Name, @Desc
DECLARE @tmp TABLE(ProductId INT, StageOrder INT, Name NVARCHAR(150), Description NVARCHAR(250));

-- Garden Peas stages
INSERT INTO @tmp VALUES
(@PeasId, 1,  N'Weigh Bridge',        NULL),
(@PeasId, 2,  N'De-podding',           NULL),
(@PeasId, 3,  N'Inspection',           NULL),
(@PeasId, 4,  N'Weighing',             NULL),
(@PeasId, 5,  N'Washing',              NULL),
(@PeasId, 6,  N'Blanching',            NULL),
(@PeasId, 7,  N'Cooling',              NULL),
(@PeasId, 8,  N'Store in crates',      NULL),
(@PeasId, 9,  N'Blast Freezing',       NULL),
(@PeasId, 10, N'Bagging & Weighing',   NULL),
(@PeasId, 11, N'Sorting & Packing',    NULL),
(@PeasId, 12, N'Storage',              NULL);

-- French Beans stages
INSERT INTO @tmp VALUES
(@BeansId, 1,  N'Weigh Bridge',        NULL),
(@BeansId, 2,  N'Snipping',            NULL),
(@BeansId, 3,  N'Inspection',          NULL),
(@BeansId, 4,  N'Weighing',            NULL),
(@BeansId, 5,  N'Washing',             NULL),
(@BeansId, 6,  N'Blanching',           NULL),
(@BeansId, 7,  N'Cooling',             NULL),
(@BeansId, 8,  N'Store in crates',     NULL),
(@BeansId, 9,  N'Blast Freezing',      NULL),
(@BeansId, 10, N'Bagging & Weighing',  NULL),
(@BeansId, 11, N'Sorting & Packing',   NULL),
(@BeansId, 12, N'Storage',             NULL);

-- Sweet Corn stages
INSERT INTO @tmp VALUES
(@CornId, 1,  N'Weigh Bridge',        NULL),
(@CornId, 2,  N'Dehusking',            NULL),
(@CornId, 3,  N'1st Blanching',        NULL),
(@CornId, 4,  N'Decobing',             NULL),
(@CornId, 5,  N'Washing',              NULL),
(@CornId, 6,  N'2nd Blanching',        NULL),
(@CornId, 7,  N'Cooling',              NULL),
(@CornId, 8,  N'Store in crates',      NULL),
(@CornId, 9,  N'Blast Freezing',       NULL),
(@CornId, 10, N'Bagging & Weighing',   NULL),
(@CornId, 11, N'Sorting & Packing',    NULL),
(@CornId, 12, N'Storage',              NULL);

-- Insert stages if missing
INSERT INTO dbo.Stages (ProductId, StageOrder, Name, Description)
SELECT t.ProductId, t.StageOrder, t.Name, t.Description
FROM @tmp t
WHERE NOT EXISTS (
  SELECT 1 FROM dbo.Stages s WHERE s.ProductId = t.ProductId AND s.StageOrder = t.StageOrder
);

-- Create Weigh Bridge parameters as StageParameters for StageOrder = 1 (for UI forms)
DECLARE @wbParams TABLE(Name NVARCHAR(150), DataType NVARCHAR(50), IsRequired BIT);
INSERT INTO @wbParams VALUES
(N'TimeStamp',               'datetime', 1),
(N'ReceivedDate',            'date',     1),
(N'ProductName',             'string',   1),
(N'RawMaterial',             'string',   1),
(N'LotNumber',               'string',   1),
(N'Variety',                 'string',   0),
(N'WeightBeforeOffloading',  'decimal',  1),
(N'WeightAfterOffloading',   'decimal',  1),
(N'ProductionQty',           'decimal',  1),
(N'SupplierName',            'string',   0);

-- Apply WB params to each product's WB stage
DECLARE @wbStageIds TABLE(StageId INT);
INSERT INTO @wbStageIds(StageId)
SELECT s.Id FROM dbo.Stages s WHERE s.StageOrder = 1 AND s.Name = N'Weigh Bridge' AND s.ProductId IN (@PeasId, @BeansId, @CornId);

INSERT INTO dbo.StageParameters (StageId, Name, DataType, IsRequired)
SELECT s.StageId, p.Name, p.DataType, p.IsRequired
FROM @wbStageIds s
CROSS JOIN @wbParams p
WHERE NOT EXISTS (
  SELECT 1
  FROM dbo.StageParameters sp
  WHERE sp.StageId = s.StageId AND sp.Name = p.Name
);

-- Helper selects matching frontend/API usage:

-- 1) GET /factories
SELECT Id, Name FROM dbo.Factories ORDER BY Id;

-- 2) GET /factories/{id}/products
DECLARE @FactoryId INT = @Factory3Id;
SELECT Id, Name, FactoryId FROM dbo.Products WHERE FactoryId = @FactoryId ORDER BY Id;

-- 3) GET /products/{id}/stages with parameters
DECLARE @ProductId INT = @PeasId; -- change to @BeansId or @CornId to test others
SELECT s.Id, s.Name, s.StageOrder AS [Order]
FROM dbo.Stages s
WHERE s.ProductId = @ProductId
ORDER BY s.StageOrder;

SELECT sp.Id, sp.StageId, sp.Name, sp.DataType, sp.IsRequired
FROM dbo.StageParameters sp
WHERE sp.StageId IN (SELECT Id FROM dbo.Stages WHERE ProductId = @ProductId)
ORDER BY sp.StageId, sp.Id;

-- 4) Example insert path: create a StageRecord and parameter values (for the current stage)
-- Note: UI posts to API, which should translate to these writes.
-- DECLARE @SomeStageId INT = (SELECT TOP 1 Id FROM dbo.Stages WHERE ProductId = @ProductId AND StageOrder = 1);
-- INSERT INTO dbo.StageRecords (StageId, BatchNumber, EnteredBy) VALUES (@SomeStageId, N'BATCH-0001', SUSER_SNAME());
-- DECLARE @StageRecordId INT = SCOPE_IDENTITY();
-- INSERT INTO dbo.StageParameterValues (StageRecordId, ParameterId, Value)
-- SELECT @StageRecordId, sp.Id, 
--   CASE sp.Name
--     WHEN 'TimeStamp' THEN CONVERT(NVARCHAR(30), SYSDATETIMEOFFSET())
--     WHEN 'ReceivedDate' THEN CONVERT(NVARCHAR(30), CAST(GETDATE() AS DATE))
--     WHEN 'ProductName' THEN N'Garden Peas'
--     WHEN 'RawMaterial' THEN N'Peas Raw'
--     WHEN 'LotNumber' THEN N'LOT-001'
--     WHEN 'Variety' THEN N'Var-A'
--     WHEN 'WeightBeforeOffloading' THEN N'1000.0'
--     WHEN 'WeightAfterOffloading' THEN N'800.0'
--     WHEN 'ProductionQty' THEN N'200.0'
--     WHEN 'SupplierName' THEN N'Supplier X'
--   END
-- FROM dbo.StageParameters sp
-- WHERE sp.StageId = @SomeStageId;

-- 5) Optional WeighBridgeRecords example (if used separately from StageParameterValues)
-- INSERT INTO dbo.WeighBridgeRecords (FactoryId, ReceivedDate, ProductName, RawMaterial, LotNumber, Variety, WeightBeforeOffloading, WeightAfterOffloading, ProductionQty, SupplierName)
-- VALUES (@Factory3Id, CAST(GETDATE() AS DATE), N'Garden Peas', N'Peas Raw', N'LOT-001', N'Var-A', 1000.0, 800.0, 200.0, N'Supplier X');
