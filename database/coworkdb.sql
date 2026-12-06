IF DB_ID(N'CoworkDB') IS NULL
BEGIN
    CREATE DATABASE CoworkDB;
END
GO

USE CoworkDB;
GO

IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
BEGIN
    CREATE TABLE Users (
        id INT IDENTITY(1,1) PRIMARY KEY,
        full_name NVARCHAR(100) NOT NULL,
        email VARCHAR(100) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        created_at DATETIME DEFAULT GETDATE(),
        phone VARCHAR(20) NULL,
        cccd VARCHAR(20) NULL,
        address NVARCHAR(255) NULL
    );
END
GO

IF OBJECT_ID(N'dbo.Jobs', N'U') IS NULL
BEGIN
    CREATE TABLE Jobs (
        id INT IDENTITY(1,1) PRIMARY KEY,
        user_id INT NOT NULL,
        title NVARCHAR(200) NOT NULL,
        location NVARCHAR(255) NULL,
        reward INT NOT NULL,
        job_type NVARCHAR(50) NULL,
        time_option NVARCHAR(50) NULL,
        description NVARCHAR(MAX) NULL,
        status VARCHAR(30) DEFAULT 'pending',
        created_at DATETIME DEFAULT GETDATE(),
        FOREIGN KEY (user_id) REFERENCES Users(id),
        experience NVARCHAR(100) NULL,
        images NVARCHAR(MAX) NULL,
        worker_id INT NULL
    );
END
GO

IF OBJECT_ID(N'dbo.Messages', N'U') IS NULL
BEGIN
    CREATE TABLE Messages (
        id INT IDENTITY(1,1) PRIMARY KEY,
        sender_id INT NOT NULL,
        receiver_id INT NOT NULL,
        job_id INT NULL,
        content NVARCHAR(MAX) NOT NULL,
        created_at DATETIME DEFAULT GETDATE(),
        FOREIGN KEY (sender_id) REFERENCES Users(id),
        FOREIGN KEY (receiver_id) REFERENCES Users(id)
    );
END
GO

IF COL_LENGTH(N'dbo.Jobs', N'hidden_by_poster') IS NULL
BEGIN
    ALTER TABLE Jobs ADD hidden_by_poster BIT DEFAULT 0;
END
GO
