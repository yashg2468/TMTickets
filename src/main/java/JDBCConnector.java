import java.sql.*;

public class JDBCConnector {
    // Set DB_URL to your MySQL database connection string (jdbc:mysql://localhost:3306/tmtickets)
    private static final String DB_URL = "jdbc:mysql://localhost:3306/tmtickets";
    private static final String DB_USER = "root";
    private static final String DB_PASSWORD = "ferraris"; 
    public static Connection getConnection() throws SQLException {
        try {
            Class.forName("com.mysql.cj.jdbc.Driver");
            // Return connection using DriverManager.getConnection with DB_URL, DB_USER, DB_PASSWORD
            return DriverManager.getConnection(DB_URL, DB_USER, DB_PASSWORD);
        } catch (ClassNotFoundException e) {
            throw new SQLException("MySQL Driver not found", e);
        }
    }
    
    public static void closeConnection(Connection conn, PreparedStatement ps, ResultSet rs) {
        try {
            if (rs != null) rs.close();
            if (ps != null) ps.close();
            if (conn != null) conn.close();
        } catch (SQLException e) {
            e.printStackTrace();
        }
    }
}
