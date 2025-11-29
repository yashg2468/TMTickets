import javax.servlet.annotation.WebServlet;
import javax.servlet.http.*;
import com.google.gson.*;
import java.io.*;
import java.sql.*;
@WebServlet("/register")
public class RegisterServlet extends HttpServlet {
    
	protected void doPost(HttpServletRequest request, HttpServletResponse response) 
	        throws IOException {
	    response.setContentType("application/json");
	    PrintWriter out = response.getWriter();
	    
	    BufferedReader reader = request.getReader();
	    JsonObject jsonRequest = JsonParser.parseReader(reader).getAsJsonObject();
	    
	    String username = jsonRequest.get("username").getAsString();
	    String email = jsonRequest.get("email").getAsString();
	    String password = jsonRequest.get("password").getAsString();
	    
	    Connection conn = null;
	    PreparedStatement ps = null;
	    ResultSet rs = null;
	    
	    try {
	        conn = JDBCConnector.getConnection();
	        
	        // CHECK FOR EXISTING EMAIL
	        String checkEmailSql = "SELECT user_id FROM users WHERE email = ?";
	        ps = conn.prepareStatement(checkEmailSql);
	        ps.setString(1, email);
	        rs = ps.executeQuery();
	        
	        if (rs.next()) {
	            JsonObject error = new JsonObject();
	            error.addProperty("success", false);
	            error.addProperty("message", "There is already an account associated with the email");
	            out.print(error.toString());
	            return;
	        }
	        rs.close();
	        ps.close();
	        
	        // ADD THIS: CHECK FOR EXISTING USERNAME
	        String checkUsernameSql = "SELECT user_id FROM users WHERE username = ?";
	        ps = conn.prepareStatement(checkUsernameSql);
	        ps.setString(1, username);
	        rs = ps.executeQuery();
	        
	        if (rs.next()) {
	            JsonObject error = new JsonObject();
	            error.addProperty("success", false);
	            error.addProperty("message", "Username is already taken");
	            out.print(error.toString());
	            return;
	        }
	        rs.close();
	        ps.close();
	        
	        // If both checks pass, insert new user
	        String insertSql = "INSERT INTO users (username, email, password, cash_balance) VALUES (?, ?, ?, 3000.0)";
	        ps = conn.prepareStatement(insertSql, Statement.RETURN_GENERATED_KEYS);
	        ps.setString(1, username);
	        ps.setString(2, email);
	        ps.setString(3, password); // In production, hash this!
	        ps.executeUpdate();
	        
	        rs = ps.getGeneratedKeys();
	        int userId = -1;
	        if (rs.next()) {
	            userId = rs.getInt(1);
	        }
	        
	        JsonObject jsonResponse = new JsonObject();
	        jsonResponse.addProperty("success", true);
	        jsonResponse.addProperty("userId", userId);
	        out.print(jsonResponse.toString());
	        
	    } catch (SQLException e) {
	        e.printStackTrace();
	        JsonObject error = new JsonObject();
	        error.addProperty("success", false);
	        error.addProperty("message", "Database error");
	        out.print(error.toString());
	    } finally {
	        JDBCConnector.closeConnection(conn, ps, rs);
	    }
	}

}