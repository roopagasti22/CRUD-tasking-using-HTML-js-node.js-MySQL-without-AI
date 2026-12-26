const express=require('express');
const mysql=require("mysql2");
const cors=require('cors');

const app=express();

app.use(express.json());
app.use(cors());
const db=mysql.createConnection({
    host:"localhost",
    user:"root",
    password:"",
    database:"crud task"
});
db.connect((err)=>{
    if(err) throw err;
    console.log("MySql connected");
});
app.post("/register",(req,res)=> {
   
    
    const {firstName,lastName,emailId,password}=req.body;
    const insSql="INSERT INTO users(firstName,lastName,emailId,password) VALUES(?,?,?,?)";

    db.query(insSql,[firstName,lastName,emailId,password],(err,result)=>{
        if(err) {
            res.json({message:"user registered successfully"});
            console.error(err);
            return result.json({message:"database error"});
        }
        return response.json({message:"user registered successfully"});
    });
        
});

app.listen(3000,()=>{
    console.log("Server running on http://localhost:3000");
})