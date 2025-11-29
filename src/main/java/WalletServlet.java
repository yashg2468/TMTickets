import javax.servlet.annotation.WebServlet;
import javax.servlet.http.*;
import com.google.gson.*;
import java.io.*;
import java.sql.*;
@WebServlet("/wallet")
public class WalletServlet extends HttpServlet {
    
    protected void doGet(HttpServletRequest request, HttpServletResponse response) 
            throws IOException {
        response.setContentType("application/json");
        PrintWriter out = response.getWriter();
        
        String username = request.getParameter("username");
        String type = request.getParameter("type");
        
        Connection conn = null;
        PreparedStatement ps = null;
        ResultSet rs = null;
        
        try {
            conn = JDBCConnector.getConnection();
            
            if ("balance".equals(type)) {
                // Get cash balance
                String sql = "SELECT cash_balance FROM users WHERE username = ?";
                ps = conn.prepareStatement(sql);
                ps.setString(1, username);
                rs = ps.executeQuery();
                
                JsonObject jsonResponse = new JsonObject();
                if (rs.next()) {
                    jsonResponse.addProperty("cashBalance", rs.getDouble("cash_balance"));
                }
                out.print(jsonResponse.toString());
                
            } else if ("portfolio".equals(type)) {
                // Get portfolio holdings
                String sql = "SELECT p.event_id, p.event_name, p.quantity, p.total_cost " +
                            "FROM portfolio p JOIN users u ON p.user_id = u.user_id " +
                            "WHERE u.username = ? AND p.quantity > 0";
                ps = conn.prepareStatement(sql);
                ps.setString(1, username);
                rs = ps.executeQuery();
                
                JsonArray portfolio = new JsonArray();
                while (rs.next()) {
                    JsonObject holding = new JsonObject();
                    holding.addProperty("eventId", rs.getString("event_id"));
                    holding.addProperty("eventName", rs.getString("event_name"));
                    holding.addProperty("quantity", rs.getInt("quantity"));
                    holding.addProperty("totalCost", rs.getDouble("total_cost"));
                    portfolio.add(holding);
                }
                out.print(portfolio.toString());
            }
            
        } catch (SQLException e) {
            e.printStackTrace();
            out.print("{}");
        } finally {
            JDBCConnector.closeConnection(conn, ps, rs);
        }
    }
}