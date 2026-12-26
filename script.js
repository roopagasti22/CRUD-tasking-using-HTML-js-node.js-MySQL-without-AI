function validateForm(){
    // console.log(document.getElementById("FIRSTName").value);
    // console.log(document.getElementById("LASTName").value);
    // console.log(document.getElementById("emailId").value);
    // console.log(document.getElementById("password").value);
    // return false;
    // alert("Form submitted successfully!");
    const userData={
        firstName:document.getElementById("FIRSTName").value,
        lastName:document.getElementById("LASTName").value,
        emailId:document.getElementById("emailId").value,
        password:document.getElementById("password").value,
    };
    console.log(userData);
    const response=fetch("http://localhost:3000/register",{
        method:"POST",
        headers:{
            "Content-Type":"application/json"
        },
        body:JSON.stringify(userData)
    })
    const result=response.json();
    console.log(result);
    return false;
}